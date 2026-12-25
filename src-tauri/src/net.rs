// Reaching the activation server from networks where the usual DNS gives an address that never connects. Seen in Algeria
// on 2026-12-20: the provider's DNS (and Google's) sometimes answered 188.114.96.7 / 188.114.97.7 for the server, which
// time out there, while Cloudflare's own DNS gave 104.21.76.82 / 172.67.191.108, which work.
//
// So the server's name is looked up here, for Nerdy's own requests only (nothing changes in Windows):
//   1. the computer's DNS, as usual (and the address that worked last), each address tried with a short connection;
//   2. when none connects within FIRST_WAIT: Cloudflare's DNS over https (by address: 1.1.1.1, 1.0.0.1), and the
//      addresses kept in licence-server/address.json ("known"), tried the same way.
// The address is only a road: the https certificate is still checked against the server's name, so a wrong address can
// not pretend to be the server.
//
// Used by the updates (update.rs) and by server_ask, the page's second way to activate and check a key (licence.ts).

use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::sync::{Arc, LazyLock, Mutex};
use std::time::Duration;

use reqwest::ClientBuilder;
use reqwest::dns::{Addrs, Name, Resolve, Resolving};
use tokio::net::TcpStream;
use tokio::task::JoinSet;
use tokio::time::timeout;

/// how long the usual addresses have before the other ways are asked
const FIRST_WAIT: Duration = Duration::from_millis(2500);
const PROBE_WAIT: Duration = Duration::from_secs(6);
const DNS_WAIT: Duration = Duration::from_secs(5);
const DNS_SERVERS: [&str; 2] = ["https://1.1.1.1/dns-query", "https://1.0.0.1/dns-query"];

/// the address that worked last, for each server name
static LAST_GOOD: LazyLock<Mutex<HashMap<String, IpAddr>>> = LazyLock::new(Default::default);

/// The addresses kept in the app for this name (none for another server, such as a test one).
fn known(host: &str) -> Vec<IpAddr> {
    let file: serde_json::Value = serde_json::from_str(include_str!("../../licence-server/address.json")).unwrap_or_default();
    let ours = file["address"].as_str().and_then(|a| a.parse::<tauri::Url>().ok());
    if ours.as_ref().and_then(|u| u.host_str()) != Some(host) {
        return vec![];
    }
    file["known"].as_array().into_iter().flatten().filter_map(|a| a.as_str()?.parse().ok()).collect()
}

/// Development tests only: what the computer's DNS "answers" (addresses with commas), to act as a network with bad ones.
#[cfg(debug_assertions)]
fn test_dns() -> Option<Vec<IpAddr>> {
    std::env::var("NERDY_TEST_DNS").ok().map(|s| s.split(',').filter_map(|a| a.trim().parse().ok()).collect())
}
#[cfg(not(debug_assertions))]
fn test_dns() -> Option<Vec<IpAddr>> {
    None
}

async fn system_dns(host: &str) -> Vec<IpAddr> {
    if let Some(ips) = test_dns() {
        return ips;
    }
    match tokio::net::lookup_host((host, 443)).await {
        Ok(found) => found.map(|a| a.ip()).collect(),
        Err(_) => vec![],
    }
}

/// The IPv4 addresses in a DNS answer written as JSON.
fn addresses_in(answer: &serde_json::Value) -> Vec<IpAddr> {
    let lines = answer["Answer"].as_array().into_iter().flatten();
    lines.filter(|l| l["type"] == 1).filter_map(|l| l["data"].as_str()?.parse().ok()).collect()
}

async fn ask_dns(server: &'static str, host: String) -> Vec<IpAddr> {
    let ask = async {
        let client = ready(ClientBuilder::new()).timeout(DNS_WAIT).build().ok()?;
        let mut url: tauri::Url = server.parse().ok()?;
        url.query_pairs_mut().append_pair("name", &host).append_pair("type", "A");
        let answer = client.get(url).header("accept", "application/dns-json").send().await.ok()?;
        serde_json::from_slice(&answer.bytes().await.ok()?).ok()
    };
    ask.await.map(|a| addresses_in(&a)).unwrap_or_default()
}

/// The first of these addresses that takes a connection.
async fn first_open(addresses: Vec<SocketAddr>) -> Option<IpAddr> {
    let mut tries = JoinSet::new();
    for a in addresses {
        tries.spawn(async move { matches!(timeout(PROBE_WAIT, TcpStream::connect(a)).await, Ok(Ok(_))).then_some(a.ip()) });
    }
    while let Some(done) = tries.join_next().await {
        if let Ok(Some(ip)) = done {
            return Some(ip);
        }
    }
    None
}

/// `usual`, unless it finds nothing within `wait`: then the first answer of `usual` and `other` together.
async fn hedged<T>(usual: impl Future<Output = Option<T>>, other: impl Future<Output = Option<T>>, wait: Duration) -> Option<T> {
    tokio::pin!(usual);
    match timeout(wait, &mut usual).await {
        Ok(Some(found)) => return Some(found),
        Ok(None) => return other.await,
        Err(_) => {}
    }
    tokio::pin!(other);
    tokio::select! {
        found = &mut usual => match found { Some(f) => Some(f), None => other.await },
        found = &mut other => match found { Some(f) => Some(f), None => usual.await },
    }
}

fn at_443(ips: Vec<IpAddr>) -> Vec<SocketAddr> {
    ips.into_iter().map(|ip| SocketAddr::new(ip, 443)).collect()
}

/// An address of the server that answers from this network.
async fn working_address(host: &str) -> Option<IpAddr> {
    let last = LAST_GOOD.lock().ok().and_then(|m| m.get(host).copied());
    let usual = async {
        let system = async { first_open(at_443(system_dns(host).await)).await };
        let again = first_open(at_443(last.into_iter().collect()));
        hedged(again, system, Duration::ZERO).await
    };
    let other = async {
        let kept = first_open(at_443(known(host)));
        let asked = async {
            let mut answers = JoinSet::new();
            for server in DNS_SERVERS {
                answers.spawn(ask_dns(server, host.to_string()));
            }
            while let Some(ips) = answers.join_next().await {
                if let Some(ip) = first_open(at_443(ips.unwrap_or_default())).await {
                    return Some(ip);
                }
            }
            None
        };
        // (the fresh answer first: the addresses kept in the app may be old)
        hedged(asked, kept, Duration::from_secs(2)).await
    };
    let found = hedged(usual, other, FIRST_WAIT).await;
    if let (Some(ip), Ok(mut m)) = (found, LAST_GOOD.lock()) {
        m.insert(host.to_string(), ip);
    }
    found
}

struct ServerDns {
    host: String,
}

impl Resolve for ServerDns {
    fn resolve(&self, name: Name) -> Resolving {
        // (any other name, such as a proxy's, is looked up as usual)
        let ours = name.as_str().eq_ignore_ascii_case(&self.host);
        let host = name.as_str().to_string();
        Box::pin(async move {
            if ours && let Some(ip) = working_address(&host).await {
                return Ok(Box::new(std::iter::once(SocketAddr::new(ip, 0))) as Addrs);
            }
            let usual: Vec<SocketAddr> = tokio::net::lookup_host((host.as_str(), 0)).await?.collect();
            Ok(Box::new(usual.into_iter()) as Addrs)
        })
    }
}

/// (the updater does the same before its own requests: the first one in sets it)
fn ready(client: ClientBuilder) -> ClientBuilder {
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        #[allow(deprecated)] // (the same one as the updater's)
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    client
}

/// A client that finds the way to this server. (Not for http or another port: a server on this computer, in the tests.)
pub fn reach(client: ClientBuilder, server: &tauri::Url) -> ClientBuilder {
    let client = ready(client);
    match (server.scheme(), server.port(), server.domain()) {
        ("https", None, Some(host)) => client.dns_resolver(Arc::new(ServerDns { host: host.to_string() })),
        _ => client,
    }
}

/// The server's address, https only (http too in development: a local server).
pub fn server_url(server: &str) -> Result<tauri::Url, String> {
    let base = server.trim().trim_end_matches('/');
    if !(base.starts_with("https://") || (cfg!(debug_assertions) && base.starts_with("http://"))) {
        return Err("the server must be https".into());
    }
    base.parse().map_err(|e| format!("{e}"))
}

/// Sends an activation or a check (POST /v1/activate) and gives the server's JSON back; an error when it cannot be
/// reached. The page trusts it no more than its own request: the proof and the refusal are checked in licence.rs.
#[tauri::command]
pub async fn server_ask(server: String, body: serde_json::Value) -> Result<serde_json::Value, String> {
    let mut url = server_url(&server)?;
    url.set_path("/v1/activate");
    let client = reach(ClientBuilder::new(), &url).timeout(Duration::from_secs(25)).build().map_err(|e| e.to_string())?;
    let answer = client.post(url).json(&body).send().await.map_err(|e| e.to_string())?;
    answer.json().await.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run<F: Future>(f: F) -> F::Output {
        tauri::async_runtime::block_on(f)
    }

    #[test]
    fn keeps_addresses_for_our_server_only() {
        assert!(!known("nerdy-licence.mo3tazx.workers.dev").is_empty());
        assert!(known("example.com").is_empty());
    }

    #[test]
    fn reads_the_addresses_of_a_dns_answer() {
        let a = serde_json::json!({"Answer": [{"type": 5, "data": "other.name"}, {"type": 1, "data": "104.21.76.82"}, {"type": 1, "data": "odd"}]});
        assert_eq!(addresses_in(&a), vec!["104.21.76.82".parse::<IpAddr>().unwrap()]);
        assert!(addresses_in(&serde_json::json!({"Status": 3})).is_empty());
    }

    #[test]
    fn takes_the_address_that_connects() {
        run(async {
            let open = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let shut = tokio::net::TcpListener::bind("127.0.0.2:0").await.unwrap();
            let shut_at = shut.local_addr().unwrap();
            drop(shut);
            assert_eq!(first_open(vec![shut_at, open.local_addr().unwrap()]).await, Some("127.0.0.1".parse().unwrap()));
            assert_eq!(first_open(vec![shut_at]).await, None);
            assert_eq!(first_open(vec![]).await, None);
        });
    }

    #[test]
    fn asks_the_other_way_only_when_needed() {
        run(async {
            let never = || std::future::pending::<Option<u8>>();
            let ms = Duration::from_millis(20);
            assert_eq!(hedged(async { Some(1) }, async { panic!("not needed") }, ms).await, Some(1));
            assert_eq!(hedged(async { None }, async { Some(2) }, ms).await, Some(2));
            assert_eq!(hedged(never(), async { Some(2) }, ms).await, Some(2));
            let slow = async {
                tokio::time::sleep(ms * 3).await;
                Some(1)
            };
            assert_eq!(hedged(slow, async { None }, ms).await, Some(1));
        });
    }

    #[test]
    fn refuses_a_server_that_is_not_https() {
        assert!(server_url("ftp://x").is_err());
        assert_eq!(server_url(" https://a.dev/ ").unwrap().as_str(), "https://a.dev/");
    }

    /// The real server, with the computer's DNS giving only addresses that never connect (needs the internet):
    ///   NERDY_TEST_DNS=192.0.2.1,192.0.2.2 cargo test --lib net::tests::live -- --ignored
    #[test]
    #[ignore]
    fn live_through_bad_dns() {
        let file: serde_json::Value = serde_json::from_str(include_str!("../../licence-server/address.json")).unwrap();
        let server = file["address"].as_str().unwrap().to_string();
        for round in ["first", "again"] {
            let start = std::time::Instant::now();
            let answer = run(server_ask(server.clone(), serde_json::json!({"key": "NERDY-AAAA", "machine": "TEST-TEST-TEST-TEST"}))).unwrap();
            println!("{round}: {answer} in {:?}, through {:?}", start.elapsed(), LAST_GOOD.lock().unwrap());
            assert_eq!(answer["error"], "format");
        }
        let host = server.trim_start_matches("https://").to_string();
        let ips = run(ask_dns(DNS_SERVERS[0], host.clone()));
        println!("Cloudflare's DNS: {ips:?}");
        assert!(!ips.is_empty());
        assert!(run(first_open(at_443(known(&host)))).is_some());
    }
}
