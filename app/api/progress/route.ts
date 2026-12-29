import { getChatGPTUser } from '../../chatgpt-auth'
import { progress } from '../../progress'

export const dynamic = 'force-dynamic'
async function personal(request:Request) {
  const user=await getChatGPTUser()
  if(!user)return Response.json({error:'sign-in'},{status:401,headers:{'Cache-Control':'private, no-store'}})
  return progress(request,user.userId)
}
export { personal as GET, personal as POST }
