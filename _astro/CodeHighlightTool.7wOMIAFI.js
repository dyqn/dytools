import{s as e,t}from"./react.Ct1_7Kam.js";import{i,r}from"./react.Diu2EmWu.js";var n=e(t(),1),a=!1,o=async()=>{if(!(a||typeof window>`u`)){if(window.hljs)a=!0;else return new Promise((e,t)=>{let i=document.createElement(`script`);i.src=`/libs/highlight.js/highlight.min.js`,i.async=!0,i.onload=()=>{a=!0,e()},i.onerror=()=>{t(Error(`Highlight.js 加载失败`))},document.head.appendChild(i),setTimeout(()=>{a||t(Error(`Highlight.js 加载超时`))},1e4)})}},s={Python:`python`,JavaScript:`javascript`,HTML:`html`,CSS:`css`,SQL:`sql`,TypeScript:`typescript`,JSX:`jsx`,JSON:`json`,Markdown:`markdown`,Go:`go`,Rust:`rust`,Java:`java`,"C++":`cpp`};async function c(e,t){if(await o(),!window.hljs)throw Error(`Highlight.js 未加载。请刷新页面重试。`);try{let i=s[t]||t.toLowerCase();return window.hljs.highlight(e,{language:i,ignoreIllegals:!0}).value}catch(t){return console.error(`Error highlighting code:`,t),e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#039;`)}}var l=i(),u=[`Python`,`JavaScript`,`HTML`,`CSS`,`SQL`,`TypeScript`,`JSX`,`JSON`,`Markdown`,`Go`,`Rust`,`Java`,`C++`],d=()=>{let e=r(),[t,i]=n.useState(``),[a,o]=n.useState(`Python`),[s,d]=n.useState(``),[f,p]=n.useState(!1),[m,h]=n.useState(null),[g,_]=n.useState(!1),[v,y]=n.useState(!1),[b,x]=n.useState(!1),S=n.useRef(null),C=n.useCallback(async(t,i)=>{if(!t.trim())d(``);else{p(!0),h(null);try{let e=await c(t,i);d(e)}catch(t){console.error(t),h(e(`代码高亮失败,请检查控制台获取更多信息。`))}finally{p(!1)}}},[]);n.useEffect(()=>(S.current&&clearTimeout(S.current),t.trim()?S.current=setTimeout(()=>{C(t,a)},500):(d(``),h(null)),()=>{S.current&&clearTimeout(S.current)}),[t,a,C]);let w=n.useCallback(()=>{if(!s)return;let t=document.createElement(`div`);t.innerHTML=s,navigator.clipboard.writeText(t.textContent||t.innerText||``).then(()=>{_(!0),x(!1),setTimeout(()=>{x(!0)},1700),setTimeout(()=>{_(!1),x(!1)},2e3)}).catch(t=>{console.error(`Failed to copy text: `,t),h(e(`复制代码失败。`))})},[s]),T=n.useCallback(()=>{if(!s)return;let e=`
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
<pre><code>${s}</code></pre>
</body>
</html>`,i=new Blob([e],{type:`text/html`}),r=new ClipboardItem({"text/html":i,"text/plain":new Blob([t],{type:`text/plain`})});navigator.clipboard.write([r]).then(()=>{y(!0),x(!1),setTimeout(()=>{x(!0)},1700),setTimeout(()=>{y(!1),x(!1)},2e3)}).catch(e=>{console.error(`Failed to copy as HTML: `,e),w()})},[s,t,w]);return l.jsxs(`div`,{className:`flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8`,children:[l.jsxs(`div`,{className:`flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8`,children:[l.jsx(`p`,{className:`text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl`,children:e(`代码高亮工具`)}),l.jsx(`p`,{className:`text-base font-normal text-gray-500 dark:text-gray-400`,children:e(`粘贴您的代码并选择语言,自动获得可用于文档的格式化代码。`)})]}),l.jsx(`div`,{className:`w-full max-w-6xl mb-6`,children:l.jsxs(`div`,{className:`flex flex-col sm:flex-row items-center gap-4`,children:[l.jsxs(`div`,{className:`relative w-full sm:w-64`,children:[l.jsx(`label`,{className:`sr-only`,htmlFor:`language-select`,children:e(`编程语言`)}),l.jsx(`select`,{id:`language-select`,value:a,onChange:e=>o(e.target.value),className:`w-full appearance-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2.5 text-gray-900 dark:text-gray-100 focus:border-primary focus:ring-primary/20 focus:ring-2`,children:u.map(e=>l.jsx(`option`,{value:e,children:e},e))}),l.jsx(`span`,{className:`material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none`,children:`expand_more`})]}),f&&l.jsxs(`div`,{className:`flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400`,children:[l.jsx(`div`,{className:`spinner`}),l.jsx(`span`,{children:e(`高亮中...`)})]})]})}),m&&l.jsx(`div`,{className:`w-full max-w-6xl mb-4`,children:l.jsx(`p`,{className:`text-red-500 bg-red-100 dark:bg-red-900/50 p-3 rounded-lg`,children:m})}),g&&l.jsx(`div`,{className:`fixed top-8 left-1/2 -translate-x-1/2 z-50 ${b?`animate-fade-out-up`:`animate-fade-in-down`}`,children:l.jsxs(`div`,{className:`bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-xl`,children:`check_circle`}),l.jsx(`span`,{className:`font-medium`,children:e(`已复制文本到剪贴板!`)})]})}),v&&l.jsx(`div`,{className:`fixed top-8 left-1/2 -translate-x-1/2 z-50 ${b?`animate-fade-out-up`:`animate-fade-in-down`}`,children:l.jsxs(`div`,{className:`bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-xl`,children:`check_circle`}),l.jsx(`span`,{className:`font-medium`,children:e(`已复制为富文本格式,可直接粘贴到Word!`)})]})}),l.jsx(`div`,{className:`w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm`,children:l.jsxs(`div`,{className:`grid grid-cols-1 lg:grid-cols-2`,children:[l.jsxs(`div`,{className:`relative flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50`,children:[l.jsxs(`div`,{className:`flex items-center justify-between mb-3 min-h-[36px]`,children:[l.jsxs(`h3`,{className:`text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-xl`,children:`code`}),e(`原始代码`)]}),l.jsxs(`span`,{className:`text-xs text-gray-400 dark:text-gray-500`,children:[e(`{n} 字符`,{n:t.length}),f&&l.jsx(`span`,{className:`ml-2`,children:e(`· 高亮中...`)})]})]}),l.jsx(`textarea`,{value:t,onChange:e=>i(e.target.value),className:`flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[400px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm font-mono leading-relaxed`,placeholder:e(`在此处粘贴您的代码...`)})]}),l.jsxs(`div`,{className:`relative flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30`,children:[l.jsxs(`div`,{className:`flex justify-between items-start mb-3 min-h-[36px]`,children:[l.jsxs(`h3`,{className:`text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-xl`,children:`auto_awesome`}),e(`高亮后的代码`)]}),l.jsxs(`div`,{className:`flex gap-2`,children:[l.jsxs(`button`,{onClick:w,disabled:!s,className:`flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-base`,children:`content_copy`}),l.jsx(`span`,{children:e(g?`已复制!`:`复制文本`)})]}),l.jsxs(`button`,{onClick:T,disabled:!s,className:`flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary border border-primary/30 dark:border-primary/40 rounded-lg text-xs font-medium hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-base`,children:`description`}),l.jsx(`span`,{children:e(`复制到Word`)})]})]})]}),l.jsx(`div`,{className:`relative bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 min-h-[400px] p-4 font-mono text-sm overflow-x-auto`,children:s?l.jsx(`pre`,{className:`leading-relaxed`,children:l.jsx(`code`,{dangerouslySetInnerHTML:{__html:s}})}):l.jsx(`div`,{className:`flex items-center justify-center h-full text-gray-400 dark:text-gray-500`,children:l.jsxs(`div`,{className:`text-center`,children:[l.jsx(`span`,{className:`material-symbols-outlined text-5xl mb-2 block opacity-50`,children:`lightbulb`}),l.jsx(`p`,{className:`text-sm`,children:e(`高亮后的代码将显示在此处`)})]})})})]})]})})]})};export{d as default};