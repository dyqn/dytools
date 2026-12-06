import{o as e}from"./rolldown-runtime-DUjHZjTj.js";import{r as t,t as n}from"./react-vendor-ffoDOej_.js";var r=e(t(),1),i=!1,a=async()=>{if(!(i||typeof window>`u`)){if(window.hljs)i=!0;else return new Promise((e,t)=>{let n=document.createElement(`script`);n.src=`./libs/highlight.js/highlight.min.js`,n.async=!0,n.onload=()=>{i=!0,e()},n.onerror=()=>{t(Error(`Highlight.js 加载失败`))},document.head.appendChild(n),setTimeout(()=>{i||t(Error(`Highlight.js 加载超时`))},1e4)})}},o={Python:`python`,JavaScript:`javascript`,HTML:`html`,CSS:`css`,SQL:`sql`,TypeScript:`typescript`,JSX:`jsx`,JSON:`json`,Markdown:`markdown`,Go:`go`,Rust:`rust`,Java:`java`,"C++":`cpp`};async function s(e,t){if(await a(),!window.hljs)throw Error(`Highlight.js 未加载。请刷新页面重试。`);try{let n=o[t]||t.toLowerCase();return window.hljs.highlight(e,{language:n,ignoreIllegals:!0}).value}catch(t){return console.error(`Error highlighting code:`,t),e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#039;`)}}var c=n(),l=[`Python`,`JavaScript`,`HTML`,`CSS`,`SQL`,`TypeScript`,`JSX`,`JSON`,`Markdown`,`Go`,`Rust`,`Java`,`C++`],u=()=>{let[e,t]=(0,r.useState)(``),[n,i]=(0,r.useState)(`Python`),[a,o]=(0,r.useState)(``),[u,d]=(0,r.useState)(!1),[f,p]=(0,r.useState)(null),[m,h]=(0,r.useState)(!1),[g,_]=(0,r.useState)(!1),[v,y]=(0,r.useState)(!1),b=(0,r.useRef)(null),x=(0,r.useCallback)(async(e,t)=>{if(!e.trim())o(``);else{d(!0),p(null);try{let n=await s(e,t);o(n)}catch(e){console.error(e),p(`代码高亮失败,请检查控制台获取更多信息。`)}finally{d(!1)}}},[]);(0,r.useEffect)(()=>(b.current&&clearTimeout(b.current),e.trim()?b.current=setTimeout(()=>{x(e,n)},500):(o(``),p(null)),()=>{b.current&&clearTimeout(b.current)}),[e,n,x]);let S=(0,r.useCallback)(()=>{if(!a)return;let e=document.createElement(`div`);e.innerHTML=a,navigator.clipboard.writeText(e.textContent||e.innerText||``).then(()=>{h(!0),y(!1),setTimeout(()=>{y(!0)},1700),setTimeout(()=>{h(!1),y(!1)},2e3)}).catch(e=>{console.error(`Failed to copy text: `,e),p(`复制代码失败。`)})},[a]),C=(0,r.useCallback)(()=>{if(!a)return;let t=`
<!DOCTYPE html>
<html>
<head>
<style>
    body {
        font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        font-size: 10pt;
        line-height: 1.4;
        margin: 0;
        padding: 0;
    }
    pre {
        background-color: #f5f5f5;
        padding: 12px;
        border-radius: 4px;
        border: 1px solid #ddd;
        margin: 0;
        max-width: 100%;
        overflow-x: auto;
        white-space: pre-wrap;
        word-wrap: break-word;
    }
    code {
        font-size: 9pt;
        display: block;
    }
    /* Highlight.js GitHub theme colors */
    .hljs-keyword { color: #d73a49; font-weight: bold; }
    .hljs-string { color: #032f62; }
    .hljs-comment { color: #6a737d; font-style: italic; }
    .hljs-number { color: #005cc5; }
    .hljs-function { color: #6f42c1; }
    .hljs-class { color: #6f42c1; font-weight: bold; }
    .hljs-title { color: #6f42c1; font-weight: bold; }
    .hljs-variable { color: #e36209; }
    .hljs-built_in { color: #005cc5; }
    .hljs-literal { color: #005cc5; }
    .hljs-attr { color: #6f42c1; }
    .hljs-tag { color: #22863a; }
    .hljs-name { color: #22863a; font-weight: bold; }
    .hljs-attribute { color: #6f42c1; }

    @page {
        margin: 2cm;
    }
</style>
</head>
<body>
<pre><code>${a}</code></pre>
</body>
</html>`,n=new Blob([t],{type:`text/html`}),r=new ClipboardItem({"text/html":n,"text/plain":new Blob([e],{type:`text/plain`})});navigator.clipboard.write([r]).then(()=>{_(!0),y(!1),setTimeout(()=>{y(!0)},1700),setTimeout(()=>{_(!1),y(!1)},2e3)}).catch(e=>{console.error(`Failed to copy as HTML: `,e),S()})},[a,e,S]);return(0,c.jsxs)(`div`,{className:`flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8`,children:[(0,c.jsxs)(`div`,{className:`flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8`,children:[(0,c.jsx)(`p`,{className:`text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl`,children:`代码高亮工具`}),(0,c.jsx)(`p`,{className:`text-base font-normal text-gray-500 dark:text-gray-400`,children:`粘贴您的代码并选择语言,自动获得可用于文档的格式化代码。`})]}),(0,c.jsx)(`div`,{className:`w-full max-w-6xl mb-6`,children:(0,c.jsxs)(`div`,{className:`flex flex-col sm:flex-row items-center gap-4`,children:[(0,c.jsxs)(`div`,{className:`relative w-full sm:w-64`,children:[(0,c.jsx)(`label`,{className:`sr-only`,htmlFor:`language-select`,children:`编程语言`}),(0,c.jsx)(`select`,{id:`language-select`,value:n,onChange:e=>i(e.target.value),className:`w-full appearance-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2.5 text-gray-900 dark:text-gray-100 focus:border-primary focus:ring-primary/20 focus:ring-2`,children:l.map(e=>(0,c.jsx)(`option`,{value:e,children:e},e))}),(0,c.jsx)(`span`,{className:`material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none`,children:`expand_more`})]}),u&&(0,c.jsxs)(`div`,{className:`flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400`,children:[(0,c.jsx)(`div`,{className:`spinner`}),(0,c.jsx)(`span`,{children:`高亮中...`})]})]})}),f&&(0,c.jsx)(`div`,{className:`w-full max-w-6xl mb-4`,children:(0,c.jsx)(`p`,{className:`text-red-500 bg-red-100 dark:bg-red-900/50 p-3 rounded-lg`,children:f})}),m&&(0,c.jsx)(`div`,{className:`fixed top-8 left-1/2 -translate-x-1/2 z-50 ${v?`animate-fade-out-up`:`animate-fade-in-down`}`,children:(0,c.jsxs)(`div`,{className:`bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-xl`,children:`check_circle`}),(0,c.jsx)(`span`,{className:`font-medium`,children:`已复制文本到剪贴板!`})]})}),g&&(0,c.jsx)(`div`,{className:`fixed top-8 left-1/2 -translate-x-1/2 z-50 ${v?`animate-fade-out-up`:`animate-fade-in-down`}`,children:(0,c.jsxs)(`div`,{className:`bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-xl`,children:`check_circle`}),(0,c.jsx)(`span`,{className:`font-medium`,children:`已复制为富文本格式,可直接粘贴到Word!`})]})}),(0,c.jsx)(`div`,{className:`w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm`,children:(0,c.jsxs)(`div`,{className:`grid grid-cols-1 lg:grid-cols-2`,children:[(0,c.jsxs)(`div`,{className:`relative flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50`,children:[(0,c.jsxs)(`div`,{className:`flex items-center justify-between mb-3 min-h-[36px]`,children:[(0,c.jsxs)(`h3`,{className:`text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-xl`,children:`code`}),`原始代码`]}),(0,c.jsxs)(`span`,{className:`text-xs text-gray-400 dark:text-gray-500`,children:[e.length,` 字符`,u&&(0,c.jsx)(`span`,{className:`ml-2`,children:`· 高亮中...`})]})]}),(0,c.jsx)(`textarea`,{value:e,onChange:e=>t(e.target.value),className:`flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[400px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm font-mono leading-relaxed`,placeholder:`在此处粘贴您的代码...`})]}),(0,c.jsxs)(`div`,{className:`relative flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30`,children:[(0,c.jsxs)(`div`,{className:`flex justify-between items-start mb-3 min-h-[36px]`,children:[(0,c.jsxs)(`h3`,{className:`text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-xl`,children:`auto_awesome`}),`高亮后的代码`]}),(0,c.jsxs)(`div`,{className:`flex gap-2`,children:[(0,c.jsxs)(`button`,{onClick:S,disabled:!a,className:`flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-base`,children:`content_copy`}),(0,c.jsx)(`span`,{children:m?`已复制!`:`复制文本`})]}),(0,c.jsxs)(`button`,{onClick:C,disabled:!a,className:`flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary border border-primary/30 dark:border-primary/40 rounded-lg text-xs font-medium hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-base`,children:`description`}),(0,c.jsx)(`span`,{children:`复制到Word`})]})]})]}),(0,c.jsx)(`div`,{className:`relative bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 min-h-[400px] p-4 font-mono text-sm overflow-x-auto`,children:a?(0,c.jsx)(`pre`,{className:`leading-relaxed`,children:(0,c.jsx)(`code`,{dangerouslySetInnerHTML:{__html:a}})}):(0,c.jsx)(`div`,{className:`flex items-center justify-center h-full text-gray-400 dark:text-gray-500`,children:(0,c.jsxs)(`div`,{className:`text-center`,children:[(0,c.jsx)(`span`,{className:`material-symbols-outlined text-5xl mb-2 block opacity-50`,children:`lightbulb`}),(0,c.jsx)(`p`,{className:`text-sm`,children:`高亮后的代码将显示在此处`})]})})})]})]})})]})};export{u as default};