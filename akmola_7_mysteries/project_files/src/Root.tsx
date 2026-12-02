import React from 'react';
import {Composition} from 'remotion';
import {Akmola} from './Akmola';
import {A7, A7Cover} from './A7';
export const Root: React.FC = () => (
  <>
    <Composition id="Akmola" component={Akmola} durationInFrames={1190} fps={30} width={1080} height={1920} />
    <Composition id="FontTest" component={() => (
      <div style={{flex:1,background:'#123',color:'#fff',fontFamily:'Montserrat',fontWeight:800,fontSize:80,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',width:'100%',height:'100%'}}>Қазақша тест<br/>ӘҒҚҢӨҰҮІ</div>
    )} durationInFrames={30} fps={30} width={1080} height={1920} />
    <Composition id="A7" component={A7} durationInFrames={3150} fps={30} width={1080} height={1920} />
    <Composition id="A7Cover" component={A7Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
