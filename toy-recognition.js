const physicalToys = (() => {
  const labels = {
    avocado: ['牛油果', 'avocado'], salmon_sushi: ['三文鱼寿司', 'salmon'],
    green_vegetable: ['生菜叶', 'greens'], dark_round: ['咖啡豆', 'coffee'],
    colored_bottle: ['瓶装饮料', 'bottled_drink'], lemon: ['柠檬片', 'lemon'],
    hamburger: ['汉堡', 'burger'], antibiotic_capsule: ['抗生素胶囊', 'capsule']
  };
  let stream, timer, generation = 0, session, config, runtime, loading, provider;
  const dialog = document.createElement('dialog');
  dialog.className = 'toy-dialog';
  document.body.append(dialog);
  const stop = () => {
    generation++;
    clearInterval(timer);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  };
  dialog.addEventListener('close', stop);
  window.addEventListener('pagehide', stop);
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  const iou = (a, b) => {
    const overlap = Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
      Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
    return overlap / (a.w*a.h + b.w*b.h - overlap);
  };
  async function load() {
    runtime = await import('./vendor/ort/ort.webgpu.min.mjs');
    runtime.env.wasm.numThreads = 1;
    runtime.env.wasm.wasmPaths = new URL('vendor/ort/', document.baseURI).href;
    const response = await fetch('models/toy-classes.json');
    if (!response.ok) throw new Error('读取类别配置失败');
    config = await response.json();
    provider = navigator.gpu ? 'webgpu' : 'wasm';
    try { await createSession(); }
    catch (error) { if (provider === 'wasm') throw error; provider = 'wasm'; await createSession(); }
  }
  async function createSession() {
    session = await runtime.InferenceSession.create('models/toy_best.onnx', {executionProviders:[provider]});
  }
  async function detect(canvas) {
    loading ??= load().catch(error => { loading = null; throw error; });
    await loading;
    const size = config.inputSize;
    const input = document.createElement('canvas');
    input.width = input.height = size;
    const ctx = input.getContext('2d');
    const scale = Math.min(size/canvas.width, size/canvas.height);
    const w = Math.round(canvas.width*scale), h = Math.round(canvas.height*scale);
    const x = Math.round((size-w)/2-.1), y = Math.round((size-h)/2-.1);
    ctx.fillStyle = '#727272';
    ctx.fillRect(0,0,size,size);
    ctx.drawImage(canvas,x,y,w,h);
    const rgba = ctx.getImageData(0,0,size,size).data;
    const area = size*size, tensor = new Float32Array(area*3);
    for (let i=0;i<area;i++) for (let c=0;c<3;c++) tensor[c*area+i] = rgba[i*4+c]/255;
    const feed = {[session.inputNames[0]]: new runtime.Tensor('float32',tensor,[1,3,size,size])};
    let outputs;
    try { outputs = await session.run(feed); }
    catch (error) {
      if (provider === 'wasm') throw error;
      provider = 'wasm';
      await createSession();
      outputs = await session.run(feed);
    }
    const {data,dims} = outputs[session.outputNames[0]];
    const n = dims[2], candidates = [];
    if (dims[1] !== 4+config.names.length) throw new Error('模型输出与类别配置不一致');
    for (let i=0;i<n;i++) {
      let confidence = 0, cls = 0;
      for (let j=0;j<config.names.length;j++) {
        const score = data[(4+j)*n+i];
        if (score > confidence) { confidence = score; cls = j; }
      }
      if (confidence < .25) continue;
      const bw = data[2*n+i], bh = data[3*n+i];
      const left = Math.max(0,(data[i]-bw/2-x)/scale);
      const top = Math.max(0,(data[n+i]-bh/2-y)/scale);
      const right = Math.min(canvas.width,(data[i]+bw/2-x)/scale);
      const bottom = Math.min(canvas.height,(data[n+i]+bh/2-y)/scale);
      if (right > left && bottom > top) candidates.push({
        name:config.names[cls], confidence, x:left,y:top,w:right-left,h:bottom-top
      });
    }
    const boxes = [];
    for (const box of candidates.sort((a,b)=>b.confidence-a.confidence)) {
      if (!boxes.some(b=>b.name===box.name && iou(b,box)>.7)) boxes.push(box);
      if (boxes.length===300) break;
    }
    return boxes;
  }
  function open(inferredTransit, onConfirmed) {
    exhibitionSession.start();
    dialog.innerHTML = '<h2>识别实体食玩</h2><p role="status"></p><video playsinline muted hidden></video><canvas hidden></canvas><div class="toy-actions"><button data-cam>打开摄像头</button><button data-flip>切换摄像头</button><button data-shot>拍照</button><button data-timer>5 秒拍照</button><button data-manual>手动录入</button><label>从照片识别 <input type="file" accept="image/*"></label><button data-close>关闭</button></div><form hidden></form>';
    const $ = selector => dialog.querySelector(selector);
    const status = $('p'), video = $('video'), canvas = $('canvas'), form = $('form');
    let facing = 'environment', raw = [], originalCounts = {}, recognizedAt = null, modelVersion = null;
    const review = counts => {
      form.hidden = false;
      form.innerHTML = Object.entries(labels).map(([key,[name,id]]) =>
        '<label class="toy-count">'+(id === 'bottled_drink' ? '▣ ' : ecologyArt(id))+name+
        ' <button type="button" data-count="'+key+'" data-delta="-1" aria-label="减少">−</button>'+
        '<input type="number" min="0" max="999" aria-label="'+name+'数量" name="'+key+'" value="'+(counts[key]||0)+'">'+
        '<button type="button" data-count="'+key+'" data-delta="1" aria-label="增加">+</button>'+
        '<button type="button" data-count="'+key+'" data-delta="0">删除</button></label>').join('')+
        '<label>底胶 <select name="gel">'+[['slow','偏慢'],['medium','适中'],['fast','偏快']].map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+
        '</select></label><p>肠道转运模拟：'+({slow:'偏慢',medium:'适中',fast:'偏快'}[inferredTransit]||'资料不足，请选择体验底胶')+'</p>'+
        '<button type="submit">确认结果</button>';
      form.elements.gel.value = exhibitionSession.current?.gutTransitSimulation?.selectedGel || inferredTransit || 'medium';
    };
    const capture = async source => {
      const w=source.videoWidth || source.width,h=source.videoHeight || source.height;
      if (!w || !h) return;
      canvas.width=w; canvas.height=h;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(source,0,0);
      stop();
      const token = generation;
      video.hidden = true;
      canvas.hidden = false;
      form.hidden = true;
      status.textContent='正在识别…';
      try {
        const boxes = await detect(canvas);
        if (token!==generation || !dialog.open) return;
        raw=boxes; originalCounts={}; recognizedAt=new Date().toISOString(); modelVersion=config.modelVersion;
        ctx.lineWidth=3; ctx.font='18px sans-serif';
        for (const box of boxes) {
          originalCounts[box.name]=(originalCounts[box.name]||0)+1;
          ctx.strokeStyle=ctx.fillStyle='#17674a';
          ctx.strokeRect(box.x,box.y,box.w,box.h);
          ctx.fillText(labels[box.name][0]+' '+Math.round(box.confidence*100)+'%',box.x,Math.max(18,box.y));
        }
        status.textContent='已识别你的生态资源，请核对结果。';
        review(originalCounts);
      } catch (error) {
        if (token===generation) status.textContent='识别失败，可手动录入。'+error.message;
      }
    };
    async function camera() {
      stop();
      const token=generation;
      status.textContent='正在请求摄像头权限…';
      try {
        const next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}},audio:false});
        if (token!==generation || !dialog.open) { next.getTracks().forEach(t=>t.stop()); return; }
        stream=next; video.srcObject=stream; await video.play();
        video.hidden=false; canvas.hidden=true; status.textContent='摄像头已开启，请将捏捏袋放入画面。';
      } catch { if(token===generation) status.textContent='摄像头不可用或权限被拒绝，可手动录入。'; }
    }
    $('[data-cam]').onclick=camera;
    $('[data-flip]').onclick=()=>{facing=facing==='environment'?'user':'environment'; camera();};
    $('[data-shot]').onclick=()=>{if (stream && video.readyState>=2) capture(video);};
    $('[data-timer]').onclick=()=>{
      if(!stream) return;
      clearInterval(timer);
      let seconds=5;
      status.textContent=seconds+' 秒后拍照';
      timer=setInterval(()=>{if(--seconds===0){clearInterval(timer); if(stream)capture(video);}else status.textContent=seconds+' 秒后拍照';},1000);
    };
    $('[data-manual]').onclick=()=>{stop(); canvas.hidden=video.hidden=true; raw=[]; originalCounts={}; recognizedAt=null; status.textContent='请填写袋中的食玩数量。'; review({});};
    $('[data-close]').onclick=()=>dialog.close();
    $('input[type=file]').onchange=async event=>{
      const file=event.target.files[0];
      if (!file) return;
      try { const image=await createImageBitmap(file,{imageOrientation:'from-image'}); try { await capture(image); } finally { image.close(); } }
      catch { status.textContent='无法读取这张照片，可手动录入。'; }
    };
    form.onclick=event=>{
      const { count,delta }=event.target.dataset;
      if(count) form.elements[count].value=Number(delta) ? Math.max(0,Math.min(999,Number(form.elements[count].value)+Number(delta))) : 0;
    };
    form.onsubmit=event=>{
      event.preventDefault();
      const confirmedCounts=Object.fromEntries(Object.keys(labels).map(key=>[key,Number(form.elements[key].value)||0]));
      const resources=Object.fromEntries(Object.entries(labels).filter(([, [,id]])=>id).map(([key,[,id]])=>[id,Math.min(2,confirmedCounts[key])]));
      const bag={modelVersion:recognizedAt ? modelVersion : null, recognizedAt, rawDetections:raw,
        originalCounts, confirmedCounts, resources, mappingVersion:1, confirmationStatus:'confirmed'};
      const current=exhibitionSession.current;
      exhibitionSession.update({physicalBagRecognition:bag,
        ecologyProfile:current.ecologyProfile ? {...current.ecologyProfile, physicalResources:resources} : null,
        gutTransitSimulation:{inferredTransit,recommendedGel:inferredTransit,selectedGel:form.elements.gel.value,confirmedAt:new Date().toISOString()},
        physicalExperience:{...current.physicalExperience,bagCompleted:true}});
      onConfirmed(resources);
      showGelStep();
    };
    function showGelStep() {
      form.hidden = false;
      status.textContent='请将选择的底胶加入你的透明捏捏袋。';
      form.innerHTML='<button type="button">已加入底胶，继续体验</button>';
      form.querySelector('button').onclick=()=>{
        exhibitionSession.update({physicalExperience:{...exhibitionSession.current.physicalExperience,gelAdded:true}});
        dialog.close();
      };
    }
    const saved=exhibitionSession.current?.physicalBagRecognition;
    if(saved){raw=saved.rawDetections; originalCounts=saved.originalCounts; recognizedAt=saved.recognizedAt; modelVersion=saved.modelVersion; review(saved.confirmedCounts);}
    if (saved && !exhibitionSession.current.physicalExperience?.gelAdded) showGelStep();
    dialog.showModal();
  }
  return {open, labels, detect, get provider() { return provider; }};
})();
