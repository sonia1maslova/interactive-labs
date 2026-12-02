import {useEffect,useRef,useState} from 'react'
export function usePlayback(initial:number,end:number,perSecond:number){
  const [value,setValue]=useState(initial),[playing,setPlaying]=useState(false)
  const frame=useRef(0),position=useRef(initial)
  function write(v:number){position.current=v;setValue(v)}
  function stop(){cancelAnimationFrame(frame.current);setPlaying(false)}
  function jump(v:number){stop();write(v)}
  function toggle(){
    if(playing){stop();return}
    if(position.current>=end)write(0)
    const start=performance.now(),from=position.current
    setPlaying(true)
    function next(now:number){
      const v=Math.min(end,from+(now-start)*perSecond/1000)
      write(v)
      if(v<end)frame.current=requestAnimationFrame(next);else setPlaying(false)
    }
    frame.current=requestAnimationFrame(next)
  }
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
  return {value,playing,jump,toggle,stop}
}
