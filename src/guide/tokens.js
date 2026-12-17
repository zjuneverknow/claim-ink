/** Design tokens: the single source of truth for colours, sizes and fonts used by the guide panel.
 *  The reader page duplicates the values as CSS variables (pages/reader/reader.css); tokens.test.js keeps both in sync. */
export const TOKENS = Object.freeze({
  ink: '#202a35', ink2: '#46525c', muted: '#5d6873',
  line: '#dfe3e0', lineStrong: '#7b8790',
  paper: '#ffffff', panel: '#ffffff', bg: '#f4f5f3',
  teal: '#1f6f64', tealSoft: '#e2f2ed', amber: '#8a5514', amberSoft: '#fff1dc',
  blue: '#2f6299', blueSoft: '#eaf2fb',
  highlight: '#ffe27a', focus: '#1a73e8',
  font: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  serif: '"Source Serif 4", "Iowan Old Style", "Palatino Linotype", Georgia, "Songti SC", serif',
  panelWidth: 400, fontBody: 13, fontSmall: 12,
});
