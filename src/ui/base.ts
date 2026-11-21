// Node（单元测试）环境没有 HTMLElement；用空基类兜底，浏览器中仍是原生 HTMLElement。
export const HtmlElementBase: typeof HTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);
