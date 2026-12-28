// Older versions of Amazon WebView may lack these JS helpers.
Object.hasOwn ||= (obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
Array.prototype.at ||= function(index) {
  return this[index < 0 ? this.length + index : index];
};
window.addEventListener('error', event=>{
  if (!document.querySelector('dialog[open]') && event.target?.tagName==='SCRIPT')
    document.body.textContent='Could not load Hollow Dice. Check for a Fire OS system update and reopen the app.';
},true);
