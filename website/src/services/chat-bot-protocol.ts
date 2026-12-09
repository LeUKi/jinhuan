const getRoutes=/^\/api\/chat-bots\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/(?:status|gallery\/(?:days|memes))$/
const postRoutes=/^\/api\/chat-bots\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/(?:messages|uploads)$/

// These routes authenticate against the robot credential rather than a browser session.
export function isChatBotProtocol(method:string,path:string) {
  return method==='GET'&&getRoutes.test(path)||method==='POST'&&postRoutes.test(path)
}
