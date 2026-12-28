const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/dist.DNy5QJBF.js","_astro/react.Ct1_7Kam.js","_astro/url-policy.BKmhREIh.js","_astro/escape.rIRjWx2-.js","_astro/errors.BtxE88YB.js","_astro/limits.C2GDXz9v.js","_astro/diagnostics.DY5xym6d.js","_astro/word-space.CzwjFa9w.js","_astro/positions.Dq5Bh__8.js","_astro/registry.C0C_BHJn.js","_astro/cell-layout.BuEffVoM.js","_astro/layered.CTXr4Tb0.js","_astro/units.CprRibLF.js","_astro/path.Dw3lap_-.js","_astro/detect-text.BKXZVs5C.js","_astro/diagram-start.B6HGsDIa.js","_astro/frontmatter.Bsg30guQ.js","_astro/char-codes.asfiTfOe.js","_astro/preload-helper.C6Vm2uMQ.js","_astro/writer.DP5hp4fV.js","_astro/style.XhQQK8r0.js","_astro/base-scales.CN8YZFIc.js","_astro/vocabulary.CPMQszgE.js","_astro/fonts.DNxoSee3.js","_astro/redux.Bm2aMhp0.js","_astro/geometry.pgcknpuz.js","_astro/inert.ntoeEAvR.js"])))=>i.map(i=>d[i]);
import{s as e,t}from"./react.Ct1_7Kam.js";import{i as n,r}from"./react.DDvrVoFN.js";import{n as i,t as a}from"./Toast.CzDPuneL.js";import{t as o}from"./preload-helper.C6Vm2uMQ.js";var s=e(t(),1),c=n(),l=e=>{let t=new DOMParser().parseFromString(e,`image/svg+xml`).documentElement;if(!t)return e;t.setAttribute(`xmlns`,`http://www.w3.org/2000/svg`);let n=t.getAttribute(`viewBox`)?.split(/[\s,]+/).map(Number),r=n&&n.length===4?n[2]:0,i=n&&n.length===4?n[3]:0;return r&&i||(r=parseFloat(t.getAttribute(`width`)||``)||800,i=parseFloat(t.getAttribute(`height`)||``)||600,t.setAttribute(`viewBox`,`0 0 ${r} ${i}`)),t.setAttribute(`width`,String(r)),t.setAttribute(`height`,String(i)),t.removeAttribute(`style`),new XMLSerializer().serializeToString(t)},u=async(e,t)=>{let n=l(e),r=new DOMParser().parseFromString(n,`image/svg+xml`).documentElement,i=parseFloat(r.getAttribute(`width`)||`800`),a=parseFloat(r.getAttribute(`height`)||`600`),o=URL.createObjectURL(new Blob([n],{type:`image/svg+xml;charset=utf-8`}));try{let e=new Image;await new Promise((t,n)=>{e.onload=()=>t(),e.onerror=()=>n(Error(`svg load failed`)),e.src=o});let n=document.createElement(`canvas`);n.width=Math.round(i*t),n.height=Math.round(a*t);let r=n.getContext(`2d`);if(!r)throw Error(`no ctx`);return r.fillStyle=`#ffffff`,r.fillRect(0,0,n.width,n.height),r.drawImage(e,0,0,n.width,n.height),await new Promise((e,t)=>n.toBlob(n=>n?e(n):t(Error(`png failed`)),`image/png`))}finally{URL.revokeObjectURL(o)}},d=[{id:`flow`,label:`流程图`,code:`flowchart TD
    A[开始] --> B{是否登录?}
    B -- 是 --> C[进入工作台]
    B -- 否 --> D[跳转登录页]
    D --> E[校验账号密码]
    E --> C
    C --> F[结束]`},{id:`sequence`,label:`时序图`,code:`sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant S as 服务端
    U->>F: 点击提交
    F->>S: POST /api/order
    S-->>F: 200 OK
    F-->>U: 显示成功提示`},{id:`class`,label:`类图`,code:`classDiagram
    class User {
      +String name
      +String email
      +login()
    }
    class Order {
      +int id
      +Decimal amount
    }
    User "1" --> "*" Order : 创建`},{id:`state`,label:`状态图`,code:`stateDiagram-v2
    [*] --> 草稿
    草稿 --> 待审核 : 提交
    待审核 --> 已发布 : 通过
    待审核 --> 草稿 : 驳回
    已发布 --> [*]`},{id:`gantt`,label:`甘特图`,code:`gantt
    title 项目排期
    dateFormat YYYY-MM-DD
    section 设计
    需求评审 :done, a1, 2026-01-01, 3d
    视觉稿 :active, a2, after a1, 5d
    section 开发
    前端实现 : a3, after a2, 10d
    联调上线 : a4, after a3, 4d`},{id:`pie`,label:`饼图`,code:`pie showData
    title 流量来源占比
    "直接访问" : 42
    "搜索引擎" : 31
    "社交媒体" : 18
    "外部引荐" : 9`},{id:`er`,label:`ER 图`,code:`erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE_ITEM : contains
    CUSTOMER {
      string name
      string email
    }
    ORDER {
      int id
      date created_at
    }`}],f=()=>{let e=r(),{toast:t,isFadingOut:n,show:f,copy:p}=i(),[m,h]=s.useState(d[0].code),[g,_]=s.useState(`flow`),[v,y]=s.useState(`default`),[b,x]=s.useState(``),[S,C]=s.useState(``),[w,T]=s.useState(!1),E=s.useRef(null),D=s.useRef(0),O=s.useCallback(async()=>{if(!E.current){let e=await o(()=>import(`./dist.DNy5QJBF.js`).then(e=>e.t),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26]));E.current=e.default}return E.current},[]),k=s.useCallback(async(e,t)=>{let n=++D.current;T(!0),C(``);try{let r=await O();r.initialize({startOnLoad:!1,theme:t,securityLevel:`strict`});let i=await r.render(`mermaid-preview-${n}`,e);if(n!==D.current)return;x(i.svg)}catch(e){if(n!==D.current)return;x(``),C(e instanceof Error?e.message:String(e))}finally{n===D.current&&T(!1)}},[O]);s.useEffect(()=>{let e=window.setTimeout(()=>{k(m,v)},350);return()=>window.clearTimeout(e)},[m,v,k]);let A=(e,t)=>{let n=URL.createObjectURL(e),r=document.createElement(`a`);r.href=n,r.download=t,r.click(),window.setTimeout(()=>URL.revokeObjectURL(n),1e3)},j=()=>{b?A(new Blob([l(b)],{type:`image/svg+xml;charset=utf-8`}),`mermaid-diagram.svg`):f(e(`请先生成图表`),`error`)},M=async()=>{if(!b)f(e(`请先生成图表`),`error`);else try{A(await u(b,2),`mermaid-diagram@2x.png`)}catch{f(e(`导出 PNG 失败`),`error`)}},N=`flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors`;return c.jsxs(`div`,{className:`flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8`,children:[c.jsxs(`div`,{className:`flex w-full max-w-7xl flex-col items-center gap-2 text-center mb-8`,children:[c.jsx(`p`,{className:`text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl`,children:e(`Mermaid 图表编辑器`)}),c.jsx(`p`,{className:`text-base font-normal text-gray-500 dark:text-gray-400`,children:e(`写几行文本就能生成流程图、时序图、甘特图与 ER 图，实时预览并导出高清 SVG / PNG，语法检查全在本地完成。`)})]}),c.jsx(a,{toast:t,isFadingOut:n}),c.jsxs(`div`,{className:`w-full max-w-7xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6`,children:[c.jsxs(`div`,{className:`flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200 dark:border-gray-700/50`,children:[d.map(t=>c.jsx(`button`,{type:`button`,onClick:()=>{_(t.id),h(t.code)},className:`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${g===t.id?`bg-primary text-white`:`bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800`}`,children:e(t.label)},t.id)),c.jsxs(`div`,{className:`ml-auto flex items-center gap-2`,children:[c.jsxs(`label`,{className:`flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300`,children:[e(`主题`),c.jsxs(`select`,{value:v,onChange:e=>y(e.target.value),className:`rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none`,children:[c.jsx(`option`,{value:`default`,children:`default`}),c.jsx(`option`,{value:`neutral`,children:`neutral`}),c.jsx(`option`,{value:`forest`,children:`forest`}),c.jsx(`option`,{value:`dark`,children:`dark`})]})]}),c.jsxs(`button`,{type:`button`,onClick:()=>void k(m,v),className:`${N} mt-4`,children:[c.jsx(`span`,{className:`material-symbols-outlined text-base`,children:`refresh`}),e(`重新渲染`)]})]})]}),c.jsxs(`div`,{className:`mt-5 grid gap-5 lg:grid-cols-2`,children:[c.jsxs(`div`,{className:`flex flex-col gap-2`,children:[c.jsxs(`div`,{className:`flex items-center justify-between`,children:[c.jsx(`label`,{className:`text-xs font-semibold text-gray-700 dark:text-gray-200`,children:e(`Mermaid 源码`)}),c.jsx(`button`,{type:`button`,onClick:()=>p(m,e(`已复制`),e(`复制失败`)),className:N,children:e(`复制源码`)})]}),c.jsx(`textarea`,{value:m,onChange:e=>{h(e.target.value),_(``)},spellCheck:!1,className:`min-h-[440px] w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none`}),S&&c.jsxs(`p`,{className:`rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-2 text-[11px] leading-relaxed break-words text-red-600 dark:text-red-400`,children:[e(`语法错误`),`：`,S]})]}),c.jsxs(`div`,{className:`flex flex-col gap-2`,children:[c.jsxs(`div`,{className:`flex items-center justify-between`,children:[c.jsxs(`label`,{className:`text-xs font-semibold text-gray-700 dark:text-gray-200`,children:[e(`图表预览`),` `,w&&`· ${e(`处理中...`)}`]}),c.jsxs(`div`,{className:`flex gap-2`,children:[c.jsx(`button`,{type:`button`,onClick:j,disabled:!b,className:N,children:e(`导出 SVG`)}),c.jsx(`button`,{type:`button`,onClick:()=>void M(),disabled:!b,className:N,children:e(`导出 PNG`)})]})]}),c.jsx(`div`,{className:`flex min-h-[440px] items-center justify-center overflow-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white p-4`,children:b?c.jsx(`div`,{className:`mermaid-output flex max-w-full items-center justify-center [&_svg]:max-w-full [&_svg]:h-auto`,dangerouslySetInnerHTML:{__html:b}}):c.jsx(`span`,{className:`text-xs text-gray-400`,children:e(S?`修正语法后自动生成`:`转换结果将显示在此处`)})})]})]}),c.jsx(`p`,{className:`mt-5 border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs text-gray-500 dark:text-gray-400`,children:e(`图表引擎按需加载，仅在首次打开本工具时下载；渲染与导出都在浏览器内完成，源码不会发送到任何服务。`)})]})]})};export{f as default,l as normalizeSvg,u as svgToPng};