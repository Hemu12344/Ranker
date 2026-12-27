export function authorize(middleware,overrides={}){
 let status=200
 const req={user:{_id:'test'},workspaceId:'workspace',workspaceRole:'member',...overrides}
 const res={status(code){status=code;return this},json(){return this}}
 middleware(req,res,()=>{})
 return status
}
