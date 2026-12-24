import * as THREE from 'three'
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelectActorStore } from "../World/SBWorld";
import { inspectMaterialSchema } from '../Renderer/Material/SBMaterialProperties';
import { SBMaterialPropertyChangeCommand } from '../Core/Command/Commands/SBMaterialPropertyChangeCommand';
import { SBColorPicker } from './SBColorPicker';
import { SBSlider } from './SBSlider';
import './SBActorPropertyPanel.css'
import '../Core/SBCSSUtils'
import { GetSpacing } from '../Core/SBCSSUtils';
import { Clamp } from '../Maths/SBBasicMaths';
import { useDraggableOutlinerStateStore } from './SBDraggableContainerStore';
import { useCmdManagerStore } from '../Core/Command/SBCommandManagerStore';

export default function SBActorPropertyPanel()
{
    const [isResizing, setIsResizing] = useState(false);

    const mouseDownPosition = useRef<THREE.Vector2>(new THREE.Vector2())
    const mouseDownDeltaPosition = useRef<THREE.Vector2>(new THREE.Vector2())
    const touchStartPosition = useRef<THREE.Vector2>(new THREE.Vector2())
    const touchDeltaPosition = useRef<THREE.Vector2>(new THREE.Vector2())

    const [panelSizeInPx, setPanelSizeInPx] = useState({ w: GetSpacing() * 90, h: 9/10 * window.innerHeight })
    const [statePosition, setStatePosition] = useState(
        {x:window.innerWidth, y:(window.innerHeight - panelSizeInPx.h)/2
        }
    )

    useEffect(() => 
    {
        const handleWindowResize = () =>
        {
            setPanelSizeInPx({ w: GetSpacing() * 90, h: 9/10 * window.innerHeight })
            setStatePosition({x:window.innerWidth, y:(window.innerHeight - panelSizeInPx.h)/2})
        }
        
        window.addEventListener('resize', handleWindowResize)
        return () => window.removeEventListener('resize', handleWindowResize)
    }, [])

    const panelTranslateShowDefault = GetSpacing() * 115
    const panelTranslateHideDefault = 0
    const [panelTranslateShow, setPanelTranslateShow] = useState(panelTranslateShowDefault)
    const [panelTranslateHide, setPanelTranslateHide] = useState(panelTranslateHideDefault)

    const safeBufferInset = 5 * GetSpacing()
    const outlinerWidth = useDraggableOutlinerStateStore((state)=>state.outlinerWidth)
    const setOutlinerDragCallback = useDraggableOutlinerStateStore((state)=>state.setOutlinerDragEventFunc)

    const selectedActor = useSelectActorStore((state) => state.selectedActor)

    const cmdManager = useCmdManagerStore((state) => state.commandManager)

    // Mouse down handler
      const handleMouseDown = useCallback(
        (e: MouseEvent) => 
        {
            mouseDownPosition.current.set(e.clientX, e.clientY)
        },
        []
      );

       // Touch start handler
      const handleTouchStart = useCallback(
        (e: TouchEvent) => 
        {
            if(e.touches.length > 0)
            {
                touchStartPosition.current.set(e.touches[0].clientX, e.touches[0].clientY)
            }
                
        },
        []
      );

      // Mouse move handler during drag
      const handleMouseMove = useCallback(
        (e: MouseEvent) => {
          if (!isResizing) return;
    
          // Calculate Delta
          mouseDownDeltaPosition.current.set(e.clientX - mouseDownPosition.current.x, 
            e.clientY - mouseDownPosition.current.y)

            handleMove({x: mouseDownDeltaPosition.current.x, y: mouseDownDeltaPosition.current.y})

            mouseDownPosition.current.set(e.clientX, e.clientY)
        },
        [isResizing]
      );

      // Touch move handler during drag
      const handleTouchMove = useCallback(
        (e: TouchEvent) => {
          if (!isResizing || e.touches.length <= 0) return;
    
          // Calculate Delta
          touchDeltaPosition.current.set(e.touches[0].clientX - touchStartPosition.current.x, 
            e.touches[0].clientY - touchStartPosition.current.y)

            handleMove({x: touchDeltaPosition.current.x, y: touchDeltaPosition.current.y})

            touchStartPosition.current.set(e.touches[0].clientX, e.touches[0].clientY)
        },
        [isResizing]
      );
    
      // Move handler during drag
      const handleMove = //useCallback(
        (delta: {x:number, y:number}) => 
    {
          // Apply
          setStatePosition((position) =>
            ({
                x: Clamp(position.x + delta.x,
                    outlinerWidth + panelTranslateShowDefault - panelSizeInPx.w + safeBufferInset,
                    window.innerWidth - safeBufferInset + panelTranslateShowDefault),
                y: Clamp(position.y + delta.y, 0, window.innerHeight - safeBufferInset)
            }))

            if(selectedActor)
            {
                setPanelTranslateHide((translation) => Math.max(translation - delta.x, 0))
            }
        }//,
        //[isResizing]
      //);
    
      // Mouse release handler
      const handleMouseUp = useCallback(() => {
        setIsResizing(false);
      }, []);

      // Touch end handler
      const handleTouchEnd = useCallback(() => {
        setIsResizing(false);
      }, []);

      //const outlinerOldWidth = useRef(outlinerWidth);
      const handleOutlinerDrag = useCallback((deltaX:number, deltaY:number) =>
        {
            if(outlinerWidth > statePosition.x - panelTranslateShowDefault 
                + panelSizeInPx.w - safeBufferInset)
                handleMove({x: deltaX, y: 0})
        },[handleMove])

        useEffect(() => 
        {       
            setOutlinerDragCallback(handleOutlinerDrag)
            return () => setOutlinerDragCallback(null)
        }, [handleOutlinerDrag, setOutlinerDragCallback])
    
      // Global event listeners attached during dragging
      useEffect(() => {
        if (isResizing) {
          window.addEventListener('mousedown', handleMouseDown)
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);

          window.addEventListener('touchstart', handleTouchStart)
          window.addEventListener('touchmove', handleTouchMove)
          window.addEventListener('touchend', handleTouchEnd)
          
          // Prevent pointer interaction/hover artifacts on 3D canvas while resizing
          document.body.style.cursor = 'pointer';
          document.body.style.userSelect = 'none';
        } else {
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
        }
    
        return () => {
          window.removeEventListener('mousedown', handleMouseDown)
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);

          window.removeEventListener('touchstart', handleTouchStart)
          window.removeEventListener('touchmove', handleTouchMove)
          window.removeEventListener('touchend', handleTouchEnd)

          document.body.style.cursor = '';
          document.body.style.userSelect = '';
        };
      }, [isResizing, handleMouseDown, handleMouseMove, handleMouseUp,
        handleTouchStart, handleTouchMove, handleTouchEnd
      ]);


    const [isOpen, setIsOpen] = useState(false)
    

    const schema = useMemo(() => {
            return selectedActor && selectedActor.object
                ? inspectMaterialSchema((selectedActor.object as THREE.Mesh).material)
                : []
        }, [selectedActor])

    return (
          
        <div 
        style={{
        position: `fixed`,    
        top: `${statePosition.y}px`, 
        left: `${statePosition.x}px`, 
        width: `${panelSizeInPx.w}px`, 
        height: `${panelSizeInPx.h}px`,
        '--translation-show': `${panelTranslateShow}px`,
        '--translation-hide': `${panelTranslateHide}px`,
        '--panel-width': `${panelSizeInPx.w}px`}}
        className={`absolute overflow-y-auto
        bg-[var(--color-default-black)] backdrop-blur-md opacity-90 border-4 
        border-[var(--color-default-grey)] flex flex-col justify-start
        border-opacity-100 rounded-xl transition-transform ease-in-out
        duration-100 ${selectedActor ? ' -translate-x-(--translation-show)' : 
        ' translate-x-(--translation-hide)'}`}>

        <div 
            onMouseDown={() => setIsResizing(true)}
            onTouchStart={() => setIsResizing(true)}
            style={{'touchAction': `none`}}
            className={`sticky top-0 -ml-4 -mr-4 flex-none h-5 bg-slate-800 opacity-80`} />

            {/*<p>{statePosition.x}, {statePosition.y}. {outlinerWidth}</p>*/}

            <div className="relative w-full p-2">
                {(selectedActor && selectedActor.object) && (
                    <>
                        
                    </>
                )}
                {/* Node Row */}
                <div
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer 
                    hover:bg-slate-800 text-slate-300
                }`}
                >
                <div className="flex items-center space-x-1.5 truncate">
                    <button
                        onClick={(e) => {
                        e.stopPropagation();
                        setIsOpen(!isOpen);
                        }}
                        className="w-3 text-slate-400 hover:text-white"
                    >
                        {isOpen ? '▼' : '▶'}
                    </button>
                    <span className="truncate">Material</span>
                </div>
                </div>
            
                {/* Node Content */}
                {(isOpen && selectedActor && selectedActor.object) && (

                    <div key={selectedActor.uuid} className="">
                    {schema.map((field) => {
                        if (field.type === 'color') {
                        return <SBColorPicker
                        key={field.key}
                        defaultColor={field.value}
                        onChange={(newColor: string)=>
                        {
                            const command = new SBMaterialPropertyChangeCommand(
                                (selectedActor.object as THREE.Mesh).material, newColor, field);
                            cmdManager.Execute(command)
                        }}>
                                    {field.label}
                                </SBColorPicker>;
                        }

                        if (field.type === 'number') {
                        return (
                            <SBSlider
                            key={field.key}
                            defaultValue={field.value}
                            onChange={(newValue: number) => 
                            {
                                const command = new SBMaterialPropertyChangeCommand(
                                (selectedActor.object as THREE.Mesh).material, newValue, field);
                                cmdManager.Execute(command)
                            }}
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            >
                                {field.label}
                            </SBSlider>
                        );
                        }

                        if (field.type === 'boolean') {
                        return (
                            <div key={field.key} className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-slate-300">{field.label}</span>
                                    <input
                                        type="checkbox"
                                        defaultChecked={Boolean(field.value)}
                                        onChange={(e) => 
                                        {
                                            const command = new SBMaterialPropertyChangeCommand(
                                                (selectedActor.object as THREE.Mesh).material, e.target.checked, field);
                                            
                                            cmdManager.Execute(command)
                                        }}
                                        className="w-4 h-4 accent-sky-500 cursor-pointer rounded-lg"
                                    />
                                </div>
                            </div>
                        );
                        }

                        if(field.type === 'select')
                        {
                            return (
                                <div key={field.key} className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-slate-300">{field.label}</span>
                                        <select
                                            defaultValue={field.value}
                                            onChange={(e) => {
                                                const option = field.options?.find(
                                                    ({ value }) => String(value) === e.target.value
                                                );
                                                if (option) 
                                                {
                                                    const command = new SBMaterialPropertyChangeCommand(
                                                        (selectedActor.object as THREE.Mesh).material, option.value, field);
                                                    
                                                    cmdManager.Execute(command)
                                                }
                                            }}
                                            className="bg-slate-800 rounded-lg text-slate-300 border border-slate-600 focus:ring-blue-500 focus:outline-none"
                                        >
                                            {field.options?.map((option) => (
                                                <option key={option.value} value={option.value}
                                                className="text-right text-xs">
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            );
                        }

                        return null;
                    })}
                    </div>
                )}
            </div>
        </div>
    )
}