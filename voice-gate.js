/* Platform 12: the microphone's noise gate, run by voice.js on the browser's audio thread, so it keeps up even while the tab is in the background.
   It learns how loud the room is and only lets sound through when it stands clearly above that: talking passes, a fan or keyboard hum does not.
   Sends {l: level 0 to 1, o: open} to the page about 12 times a second. */
registerProcessor('p12-gate',class extends AudioWorkletProcessor{
  constructor(){super();this.floor=.004;this.env=0;this.gain=0;this.hold=0;this.n=0;this.peak=0;
    /* 12 ms of delay, so the gate is already open when a word starts */
    this.buf=new Float32Array(Math.ceil(sampleRate*.012));this.w=0}
  process(inp,out){const x=inp[0]&&inp[0][0],y=out[0][0];if(!y)return true;const N=y.length;let s=0;if(x)for(let i=0;i<N;i++)s+=x[i]*x[i];
    const rms=Math.sqrt(s/N),dt=N/sampleRate;
    this.env=rms>this.env?rms:this.env+(rms-this.env)*Math.min(1,dt/.05);
    /* the room's own noise: falls quickly, rises slowly */
    this.floor+=(this.env-this.floor)*Math.min(1,dt/(this.env<this.floor?.25:12));this.floor=Math.min(.03,Math.max(.0008,this.floor));
    const need=Math.max(.0065,this.floor*2.6);
    if(this.env>need)this.hold=.38;else if(this.env<need*.7)this.hold-=dt;
    const to=this.hold>0?1:0,k=1-Math.exp(-1/(sampleRate*(to?.004:.07))),L=this.buf.length;
    for(let i=0;i<N;i++){this.gain+=(to-this.gain)*k;y[i]=this.buf[this.w]*this.gain;this.buf[this.w]=x?x[i]:0;this.w=(this.w+1)%L}
    this.peak=Math.max(this.peak,rms);if((this.n+=N)>sampleRate/12){this.port.postMessage({l:Math.min(1,Math.sqrt(this.peak*4)),o:to});this.n=0;this.peak=0}
    return true}});
