import {it,expect} from 'vitest'
import {fixture} from './testFixture'
import {DATA_SIZE,PC_MONS,BOX_MON_SIZE} from './eliteSave'
import {readGameSave} from './readGameSave'

it('identifie le jeu par les sections, y compris avec une annexe RTC et un nom trompeur',async()=>{
 const er=new ArrayBuffer(131088),v=new DataView(er)
 for(let i=0;i<20;i++){
  const footer=(19-i)*4096+DATA_SIZE
  v.setUint16(footer,i,true)
  v.setUint32(footer+4,0x08012025,true)
 }
 const offset=PC_MONS+24*30*BOX_MON_SIZE+16
 v.setUint32((19-Math.floor(offset/DATA_SIZE))*4096+offset%DATA_SIZE,1+(290<<16)+(13<<27),true)
 const result=await readGameSave(er,'radical-red.sav')
 expect(result.game).toBe('elite-redux')
 if(result.game==='elite-redux')expect(result.save.pc[0]).toMatchObject({box:25,dead:true,hiddenType:"Electric",moves:[290]})
 const rr=await readGameSave(fixture().buffer,'elite-redux.srm')
 expect(rr.game).toBe('radical-red')
 await expect(readGameSave(new ArrayBuffer(50),'elite-redux.sav')).rejects.toThrow()
})
