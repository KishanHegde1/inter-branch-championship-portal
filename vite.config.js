import {loadEnv} from 'vite'
export default ({mode})=>{
  const env=loadEnv(mode,process.cwd(),'')
  const define={}
  for(const key of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY']){
    const value=env['VITE_'+key]||env[key]
    if(value&&key.endsWith('KEY')&&!value.startsWith('sb_publishable_'))throw Error('Expected Supabase publishable key')
    if(value)define['import.meta.env.VITE_'+key]=JSON.stringify(value)
  }
  return {define}
}
