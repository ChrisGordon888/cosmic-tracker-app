export type FieldPoint={x:number;y:number};
export type FieldView={x:number;y:number;zoom:number};
export function fieldView(x:number,y:number,zoom:number,extent:number):FieldView{const z=Math.max(.08,Math.min(1.8,zoom)),limit=extent*z;return {x:Math.max(-limit,Math.min(limit,x)),y:Math.max(-limit,Math.min(limit,y)),zoom:z};}
/** Keep the content beneath the gesture midpoint stationary while scaling. */
export function pinchView(start:FieldView,origin:FieldPoint,midpoint:FieldPoint,ratio:number,extent:number){const zoom=Math.max(.08,Math.min(1.8,start.zoom*ratio)),scale=zoom/start.zoom;return fieldView(midpoint.x-(origin.x-start.x)*scale,midpoint.y-(origin.y-start.y)*scale,zoom,extent);}
