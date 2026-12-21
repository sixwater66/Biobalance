const kioskPrint = (() => {
  const base = 'http://127.0.0.1:8767';
  const enabled = new URLSearchParams(location.search).get('kiosk') === '1';
  const tokenKey = 'biobalance-print-pairing';
  async function request(path, body) {
    const token = sessionStorage.getItem(tokenKey);
    if (!token) throw new Error('请工作人员完成本机打印配对。');
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST', body,
      headers: {Authorization:'Bearer '+token},
      signal: AbortSignal.timeout(body === undefined ? 25000 : 55000)
    });
    if (response.status === 403) throw new Error('打印配对无效，请工作人员重新配对。');
    return response.json();
  }
  async function pair() {
    const dialog = document.createElement('dialog');
    const form = document.createElement('form');
    form.method = 'dialog';
    form.innerHTML = '<label>工作人员配对码 <input type="password" name="token" autocomplete="off" required></label> <button value="pair">配对</button> <button value="cancel" formnovalidate>取消</button>';
    dialog.append(form);
    document.body.append(dialog);
    await new Promise(resolve => {
      dialog.addEventListener('close', resolve, {once:true});
      dialog.showModal();
    });
    if (dialog.returnValue === 'pair') sessionStorage.setItem(tokenKey, form.elements.token.value.trim());
    dialog.remove();
    return status();
  }
  async function status() {
    if (!sessionStorage.getItem(tokenKey)) return '请工作人员完成本机打印配对。';
    try {
      const printer = await request('/printer/status');
      if (!printer.connected) return '未检测到硕方 T50 Pro，请检查 USB 连接。';
      return printer.state === 'Waiting' ? '硕方 T50 Pro 已连接，可以打印。' : '打印机暂未就绪。';
    } catch (error) {
      return error.message.includes('配对') ? error.message : '本地打印服务未运行或不可访问，请联系工作人员。';
    }
  }
  async function print(node, isCurrent, displayId) {
    if (!sessionStorage.getItem(tokenKey)) await pair();
    if (!sessionStorage.getItem(tokenKey) || !isCurrent()) return '已取消打印。';
    const source = await htmlToImage.toCanvas(node,{pixelRatio:3,skipFonts:true});
    const canvas = document.createElement('canvas');
    canvas.width=320; canvas.height=480;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,320,480);
    ctx.drawImage(source,0,0,320,480);
    const pixels=ctx.getImageData(0,0,320,480);
    for(let i=0;i<pixels.data.length;i+=4){
      const v=(pixels.data[i]*.299+pixels.data[i+1]*.587+pixels.data[i+2]*.114)<160?0:255;
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;
    }
    ctx.putImageData(pixels,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob || !isCurrent()) return '当前体验已切换，请重新预览。';
    const dialog=document.createElement('dialog'), title=document.createElement('h2');
    title.textContent='确认打印 · '+displayId;
    const form=document.createElement('form');
    form.method='dialog';
    form.innerHTML='<button value="cancel">取消</button> <button value="print">打印一张</button>';
    canvas.style.cssText='display:block;image-rendering:pixelated;max-width:80vw';
    dialog.append(title,canvas,form);
    document.body.append(dialog);
    const choice=await new Promise(resolve=>{
      dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true});
      dialog.showModal();
    });
    dialog.remove();
    if(choice!=='print' || !isCurrent()) return '已取消打印。';
    const preview=await request('/printer/preview',blob);
    if(!preview.jobId || !isCurrent()) return '无法准备打印标签。';
    const result=await request('/printer/print',preview.jobId);
    if(result.state==='submitted') return '打印任务已提交，请确认标签是否出纸。';
    if(result.state==='unknown') return '打印状态未知，请先检查是否出纸。';
    return '打印未提交，请检查打印机状态后重试。';
  }
  return {enabled,pair,status,print};
})();
