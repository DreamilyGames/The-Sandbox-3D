import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export type SBOutlinerDragEventType = ((deltaX: number, deltaY: number)=>void) | null

//Initialize the var ONCE, protected against Vite HMR re-evaluations
let outlinerWidthDefault: number;
let outlinerDragEvent: SBOutlinerDragEventType;

if (import.meta.hot && import.meta.hot.data.outlinerWidthDefault) 
{
  //Reuse the existing instance if Vite is hot-reloading
  outlinerWidthDefault = import.meta.hot.data.outlinerWidthDefault;
} 
else 
{
  //Otherwise, create it fresh on initial app boot
  outlinerWidthDefault = window.innerWidth / 2.5;
}

if (import.meta.hot && import.meta.hot.data.outlinerDragEvent) 
{
  //Reuse the existing instance if Vite is hot-reloading
  outlinerDragEvent = import.meta.hot.data.outlinerDragEvent;
} 
else 
{
  //Otherwise, create it fresh on initial app boot
  outlinerDragEvent = null;
}

//Save it to Vite's hot data cache so it survives file saves
if (import.meta.hot) 
{
  import.meta.hot.data.outlinerWidthDefault = outlinerWidthDefault;
  import.meta.hot.data.outlinerDragEvent = outlinerDragEvent;
}

export interface SBDraggableOutlinerState 
{
    outlinerWidth: number
    setOutlinerWidth: (w: number)=>void

    outlinerDragEventFunc: SBOutlinerDragEventType
    setOutlinerDragEventFunc: (func: SBOutlinerDragEventType)=>void
}

export const useDraggableOutlinerStateStore = create<SBDraggableOutlinerState>()
(
    subscribeWithSelector((set) => 
    ({
        outlinerWidth: outlinerWidthDefault,
        setOutlinerWidth: (w: number) => set({outlinerWidth: w}),

        outlinerDragEventFunc : outlinerDragEvent,
        setOutlinerDragEventFunc: (func: SBOutlinerDragEventType)=> set({outlinerDragEventFunc: func})
    }))
)