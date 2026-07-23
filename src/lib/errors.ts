export function mapHttpError(status: number): string {
  switch (status) {
    case 401:
      return "API Key 错误";
    case 404:
      return "URL 错误";
    case 429:
      return "请求过快";
    case 500:
    case 502:
    case 503:
      return "服务器异常";
    default:
      return `请求失败（${status}）`;
  }
}

export function mapNetworkError(error: unknown): string {
  if (error instanceof DOMException && error.name === "AbortError") {
    return "已停止生成";
  }
  if (error instanceof TypeError) {
    return "连接失败（多为 CORS 拦截，或地址不可达；浏览器无法跨域调用未放行的 API）";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "连接失败";
}
