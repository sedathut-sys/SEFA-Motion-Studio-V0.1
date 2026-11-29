import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {draw,W,H,FPS,FRAMES} from './scene-v02.js';
const Trailer=()=>{const frame=useCurrentFrame(),ref=useRef(null);useLayoutEffect(()=>{draw(ref.current.getContext('2d'),frame)},[frame]);return <AbsoluteFill style={{backgroundColor:'#000'}}><canvas ref={ref} width={W} height={H} style={{width:'100%',height:'100%'}}/><Audio src={staticFile('score.wav')}/></AbsoluteFill>};
const Root=()=> <Composition id="SonFiloTrailer" component={Trailer} width={W} height={H} fps={FPS} durationInFrames={FRAMES}/>;
registerRoot(Root);
