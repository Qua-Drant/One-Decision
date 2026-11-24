export const BASE_CSS = `
:host{display:block;container-type:inline-size;color:var(--od-ink,#1C2A35);font-family:var(--od-sans,'Noto Sans SC','Noto Sans CJK SC','PingFang SC','Microsoft YaHei',sans-serif);font-size:14px;line-height:1.6}
*{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:var(--od-tick,#B6C0C5) transparent}
*::-webkit-scrollbar{width:8px;height:8px}
*::-webkit-scrollbar-track{background:transparent}
*::-webkit-scrollbar-thumb{background:var(--od-tick,#B6C0C5);border-radius:4px}
*::-webkit-scrollbar-thumb:hover{background:var(--od-secondary,#5B6871)}
h3,h4{margin:0 0 8px;font-weight:600}
h3{font-size:16px}
h4{font-size:14px;color:var(--od-secondary,#5B6871)}
.card{background:var(--od-paper,#F4F5F2);border:1px solid var(--od-line,#D9DEE0);border-radius:0;padding:14px 16px}
.num{font-family:var(--od-mono,'IBM Plex Mono',monospace)}
.muted{color:var(--od-muted,#7A8489);font-size:12px}
.accent{color:var(--od-now,#C8206A)}
button{font:inherit;font-size:13px;color:var(--od-ink,#1C2A35);background:transparent;border:1px solid var(--od-tick,#B6C0C5);border-radius:0;padding:4px 10px;cursor:pointer}
button:hover{border-color:var(--od-ink,#1C2A35)}
button.primary{border-color:var(--od-now,#C8206A);color:var(--od-now,#C8206A)}
input,select{font:inherit;font-size:13px;color:var(--od-ink,#1C2A35);background:transparent;border:0;border-bottom:1px solid var(--od-tick,#B6C0C5);border-radius:0;padding:4px 2px;width:100%;min-width:0}
input:focus{outline:none;border-bottom-color:var(--od-ink,#1C2A35)}
input[type=number]{font-family:var(--od-mono,'IBM Plex Mono',monospace)}
.alert{border:1px solid var(--od-now,#C8206A);border-radius:0;padding:8px 12px;margin-top:10px;font-size:13px}
.alert ul{margin:4px 0 0;padding-left:18px}
.alert.warn{border-color:var(--od-tick,#B6C0C5);color:var(--od-secondary,#5B6871)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:right;padding:5px 8px;border-bottom:1px solid var(--od-line,#D9DEE0)}
th:first-child,td:first-child{text-align:left}
th{color:var(--od-secondary,#5B6871);font-weight:600}
ul.plain{margin:4px 0 0;padding-left:18px}
`;
