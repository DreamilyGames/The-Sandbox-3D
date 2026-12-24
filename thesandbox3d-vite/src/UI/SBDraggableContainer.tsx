import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { IsDeviceMobilePhone } from '../Core/SBClientDevice';
import { GetSpacing } from '../Core/SBCSSUtils';
import { useDraggableOutlinerStateStore } from './SBDraggableContainerStore';
import { Clamp } from '../Maths/SBBasicMaths';

interface SBDraggableOutlinerProps {
  children: React.ReactNode;
}

export function SBDraggableOutliner({
  children
}: SBDraggableOutlinerProps) 
{
  const outlinerWidth = useDraggableOutlinerStateStore((state) => state.outlinerWidth)
  const setOutlinerWidth = useDraggableOutlinerStateStore((state) => state.setOutlinerWidth)
  const outlinerDragEventFunc = useDraggableOutlinerStateStore((state) => state.outlinerDragEventFunc)
  const minWidth = 110
  const [lastOutlinerWidth, setLastOutlinerWidth] = useState(outlinerWidth)

  useEffect(() => 
  {
      const handleWindowResize = () =>
      {
          setOutlinerWidth(window.innerWidth / 2.50)
      }
      
      window.addEventListener('resize', handleWindowResize)
      window.addEventListener('orientationchange', handleWindowResize)

      return () => 
      {
        window.removeEventListener('resize', handleWindowResize)
        window.removeEventListener('orientationchange', handleWindowResize)
      }
  }, [])

  
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  

  const handleMove = useCallback(
    (clientX: number, clientY: number) =>
    {
      if (!isResizing) return;
      // Calculate new width relative to viewport screen position
      let newWidth = clientX < minWidth ? minWidth : clientX;

      setOutlinerWidth(newWidth);
      if(outlinerDragEventFunc)
      {
          outlinerDragEventFunc(newWidth - lastOutlinerWidth, clientY)
          setLastOutlinerWidth(newWidth)
      }
    }, 
    [isResizing, minWidth, outlinerDragEventFunc]
  )

  // Mouse move handler during drag
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY)
    },
    [isResizing, outlinerDragEventFunc]
  );

  // Touch move handler during drag
  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if(e.touches.length > 0)
        handleMove(e.touches[0].clientX, e.touches[0].clientY)
    },
    [isResizing, outlinerDragEventFunc]
  );

  // Mouse release handler
  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Global event listeners attached during dragging
  useEffect(() => 
  {
    if (isResizing) 
    {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);

      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
      
      // Prevent pointer interaction/hover artifacts on 3D canvas while resizing
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } 
    else 
    {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return (
    <aside
      ref={sidebarRef}
      style={{ width: `${outlinerWidth}px`,
                '--left-margin': `max(env(safe-area-inset-left, 0px), calc(var(--spacing)*3))`,
                '--right-margin': `max(env(safe-area-inset-right, 0px), 7.5px)`}}
      className="relative h-full overflow-hidden
      select-none pl-(--left-margin)
       pr-3 text-left text-slate-200 flex flex-col z-10"
    >
      {/* Outliner Content */}
      <div className="flex flex-1 min-h-0 w-full flex-col">
        {children}
      </div>

      {/* 
        Draggable Resize Handle:
        - Absolute positioned on the right border
        - w-2 (8px width) gives a comfortable hit area for mouse interaction
        - Hover highlight effect
      */}
      <div
      onMouseDown={(e) => 
      {
        setLastOutlinerWidth(outlinerWidth)
        setIsResizing(true)
      }}
      onTouchStart={(e) => 
      {
        setLastOutlinerWidth(outlinerWidth)
        setIsResizing(true)
      }}
      className={`absolute top-0 -right-0 w-7 translate-x-1/2 h-full 
        z-40 flex items-center justify-center bg-none`
        }
      >
        <div
        className={`w-3 h-full cursor-col-resize z-20 group 
          flex items-center justify-center transition-colors ${
          isResizing ? 'bg-sky-500/50' : 'bg-slate-600 hover:bg-sky-500/30'
        }`}>
          {/* Visible Divider Line Indicator */}
          <div
            className={`w-0.5 h-full transition-colors ${
              isResizing ? 'bg-[var(--color-default-white)]' 
              : 'bg-transparent group-hover:bg-sky-400/80'
            }`}
          />
        </div>
      </div>
      
    </aside>
  );
}