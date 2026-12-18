// What the page needs before React: the key of the saved look and the script that applies it before the first paint (no React here, the layout is a server component).
export const THEME_KEY = "examBuilder.theme";
// (the palette of the Modern look: theme.ts)
export const PALETTE_KEY = "examBuilder.modernPalette";

export const THEME_BOOT_SCRIPT = `try{var m=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(m!=="light"&&m!=="dark"&&m!=="modern")m="light";var d=m==="dark"||m==="modern"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=d?"dark":"light";r.dataset.themeMode=m;if(m==="modern"){r.dataset.skin="modern";var p=localStorage.getItem(${JSON.stringify(PALETTE_KEY)});r.dataset.palette=p==="teal"||p==="night"?p:"rose"}}catch(e){}`;
