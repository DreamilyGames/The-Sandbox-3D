import React, { useRef, useState, Component, type Dispatch, type SetStateAction, useEffect, type MouseEventHandler, useMemo, type ChangeEvent, Suspense } from 'react'
import * as THREE from 'three'
import { OrbitControls, Html, useProgress, Grid, useGLTF, Environment } from '@react-three/drei'
import { Canvas, useFrame, type ThreeElements, type ThreeEvent
 } from '@react-three/fiber'
import './index.css'
import './SBSandbox.css'
import { useSelectActorStore, type SBWorld } from './World/SBWorld'
import {SBActor} from './Actor/SBActor'
import { GLTFLoader, type OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {v4 as uuidv4} from 'uuid';
import { SBSceneGraphNode } from './UI/SBSceneGraphNode'
import { SBThreeJSTexturePreview } from './UI/SBThreeJSTexturePreview'
import { SBColorPicker } from './UI/SBColorPicker'
import { suspend } from 'suspend-react'
import { SBDraggableOutliner } from './UI/SBDraggableContainer'
import { GetTailwindColor } from './UI/SBTailwindCSSReader'
import { SBSlider } from './UI/SBSlider'
import { inspectMaterialSchema, updateMaterialProperty } from './Renderer/Material/SBMaterialProperties'
import { SBSaveButton } from './UI/SBSaveButton'
import { SBLoadButton } from './UI/SBLoadButton'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { useCameraCtrlStore } from './World/SBCamera'
import HTMLSBWorldDrawer from './World/SBWorldDrawer'
import { useWorldStore, type SBWorldStoreState } from "./World/SBWorldStore"
import { SBUndoButton } from './UI/SBUndoButton'
import { SBRedoButton } from './UI/SBRedoButton'
import { useCmdManagerStore } from './Core/Command/SBCommandManagerStore'
import { SBAboutCreator } from './UI/SBAboutCreator'
import SBActorPropertyPanel from './UI/SBActorPropertyPanel'
import { GetScreenOrientation, IsDeviceMobilePhone } from './Core/SBClientDevice'

type SaveFilePickerWindow = Window & 
{
    showSaveFilePicker?: (options: {
        suggestedName: string;
        types: { description: string; accept: Record<string, string[]> }[];
    }) => Promise<{
        createWritable: () => Promise<{
            write: (data: Blob) => Promise<void>;
            close: () => Promise<void>;
        }>;
    }>;
}

function Loader() 
{
  const { progress } = useProgress()
  return (<Html center className="text-white font-mono">{progress.toFixed(0)}% loaded</Html>)
}

export default function Sandbox() 
{
    const setOrbitalCameraCtrl = useCameraCtrlStore((state:any) => state.setOrbitalCameraCtrl)
    const setOrbitalCameraRotatingFlag = useCameraCtrlStore((state:any) => state.setOrbitalCameraRotatingFlag)
    
    const selectedActor = useSelectActorStore((state) => state.selectedActor)
    const setSelectedActor = useSelectActorStore((state) => state.setSelectedActor)

    const hoveredActor = useSelectActorStore((state) => state.hoveredActor)
    const setHoveredActor = useSelectActorStore((state) => state.setHoveredActor)

    const [isOpen, setIsOpen] = useState(false)

    const orbitalCameraCtrlRefCallback = (instance: OrbitControlsImpl | null)=>
    {
        if (instance) 
        {
            setOrbitalCameraCtrl(instance);
        }
    }

    //const [screenDim, setScreenDim] = useState({w: window.innerWidth})

    const de_trs = () =>
    {
        if(!selectedActor || !selectedActor.object)
            return ""

        const mat = (selectedActor.object as THREE.Mesh).matrix
        
        const t = new THREE.Vector3()
        const r = new THREE.Quaternion()
        const s = new THREE.Vector3()

        mat.decompose(t, r, s)

        return `Translation: (${t.x.toFixed(2)}, ${t.y.toFixed(2)}, ${t.z.toFixed(2)})\nRotation: (${r.x.toFixed(2)}, ${r.y.toFixed(2)}, ${r.z.toFixed(2)}, ${r.w.toFixed(2)})\nScale: (${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)})`
    }

    const schema = useMemo(() => {
        return selectedActor && selectedActor.object
            ? inspectMaterialSchema((selectedActor.object as THREE.Mesh).material)
            : []
    }, [selectedActor])

    //Use this if a subscription to the selected model is needed in the future. 
    // Currently, it is not used.
    /*useEffect(() => 
    {    
        const unsubscribe = useSelectModelStore.subscribe(
            (state:any) => state.selectedModel,
            (newModel:any) => 
            {
                
            }
        )
        return () => unsubscribe() // Cleanup subscription on unmount
    }, [])*/
    
    const defaultGLTF = useGLTF("/models/motorcycles/BMW/S1000 RR/new_bike.glb")
    const pivotTransformsRef = useRef(new Map<string, React.RefObject<THREE.Matrix4>>())
    const gWorld = useWorldStore((state:SBWorldStoreState) => state.world)

    const cmdManager = useCmdManagerStore((state) => state.commandManager)

    const [tetmatString, setTetmatString] = useState<string>("")
    
    

    const updateTetmatString = () =>
    {
        let str = ""

        const _actor = selectedActor
        
        if(!_actor || !_actor.object)
            return ""
        
        const mat = (_actor.object as THREE.Mesh).matrix
        const matarr = mat.toArray()

        for(let i = 0; i < matarr.length; ++i)
        {
            str += matarr[i].toFixed(2) + ", "
            if ((i > 0) && ((i+1) % 4) === 0) 
            {
                str += "\n"
            }
        }
        return str
    }

    useMemo(() => 
    {
        gWorld.SetScene(defaultGLTF.scene)
    }, [])

    const handleLoad = async (event: ChangeEvent<HTMLInputElement>) => 
    {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
    
        if(file.name.endsWith('.gltf')) 
        {
          //gltf files are not supported yet because 
          // reading them requires fetching the external resources 
          // (textures, etc.) which is not implemented yet

          alert('GLTF files are not supported yet. Please use GLB files.');
          return;
        }
    
        try {
          const data = await file.arrayBuffer();
          new GLTFLoader().parse(
            data,
            '',
            (gltf) => {
              gWorld.SetScene(gltf.scene)
              pivotTransformsRef.current.clear()
              setSelectedActor(null)
            },
            (loadError) => {
              
              console.error('Failed to load glTF file:', loadError);
            },
          );
        } catch (loadError) {
          console.error('Failed to read glTF file:', loadError);
        }
    };

    const handleSave = async () => {
        const pickerWindow = window as SaveFilePickerWindow

        try {
            const fileHandlePromise = pickerWindow.showSaveFilePicker?.({
                suggestedName: 'sandbox-scene.glb',
                types: [{
                    description: 'Binary glTF model',
                    accept: { 'model/gltf-binary': ['.glb'] },
                }],
            })

            if(!gWorld.threeScene)
            {
                alert('gWorld.threeScene is null')
                return
            }

            const exporter = new GLTFExporter()
            let result: ArrayBuffer
            try {
                result = await new Promise<ArrayBuffer>((resolve, reject) => {
                    exporter.parse(
                        gWorld.UpdateScene()!,
                        (output) => {
                            if (output instanceof ArrayBuffer) {
                                resolve(output)
                            } else {
                                reject(new Error('GLTFExporter did not return binary output'))
                            }
                        },
                        reject,
                        { binary: true },
                    )
                })
            } catch (error) 
            {
                alert('Failed to export the GLB model')
                return
            }
            const blob = new Blob([result], { type: 'model/gltf-binary' })

            if (fileHandlePromise) {
                const fileHandle = await fileHandlePromise
                const writable = await fileHandle.createWritable()
                await writable.write(blob)
                await writable.close()
            } else {
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = 'sandbox-scene.glb'
                link.click()
                window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            }
        } catch (error) 
        {
            if (error instanceof DOMException && error.name === 'AbortError')
                alert('Closed the save dialog without saving.')
        }
    }

    /**const vv = window.visualViewport
    const sync = () => {
    const h = vv?.height ?? window.innerHeight
    document.documentElement.style.setProperty('--app-h', `${h}px`)
    
    }
    vv?.addEventListener('resize', sync)
    window.addEventListener('orientationchange', sync)

    const [debugflag, setDebugflag] = useState(false)

    document.addEventListener('focusout', () => {

        
    // Wait for the keyboard to close, then nudge WebKit to re-measure.
    setTimeout(() => {
        window.scrollTo(0, 0)
        console.log('hellobitch')
        setDebugflag(true)
        sync()
    }, 150)
    })
    sync()**/
    
    const viewportTooSmallFlag =
    GetScreenOrientation() === `portrait`
    window.innerWidth < 380 ||                       // physically tiny viewport
    window.innerHeight < 480 ||                       // cramped vertically (keyboard open, etc.)
    (IsDeviceMobilePhone() && window.innerWidth < 340);            // small phone even in landscape

    return (
        <div className={`flex h-dvh w-dvw overflow-hidden bg-gray-100 
        ${viewportTooSmallFlag ? "items-center justify-center" : ""}`}>
            {viewportTooSmallFlag ? 
            (
                <div className="small-viewport-message">
                    <h1>Screen too small</h1>
                    <h2>Try using a computer or landscape on your phone.</h2>
                </div>
            ) : 
            (
                <>
                    <SBDraggableOutliner>

                        {/*debugflag ? <p>hi</p> : <></>*/}
                    
                        {/* Scene Graph */}
                        <h1 className={`justify-start 
                            text-base text-(--color-default-darker-white)!`}>
                            Scene
                        </h1>

                        <div className='relative h-1 w-full bg-(--color-default-grey)'/>

                        <div className='pt-2 min-h-0 flex-1 overflow-auto'>
                            {gWorld.threeScene ? Array.from(gWorld.actors.entries()).map((child)=>
                            (
                                <SBSceneGraphNode actor={child[1]} 
                                key={child[0]}
                                onSelect={(obj)=>
                                {
                                    setSelectedActor(obj)
                                }}
                                onHover={(obj)=>
                                {
                                    setHoveredActor(obj)
                                }} 
                                />
                            )) : (<></>)}
                        </div>
                    
                    </SBDraggableOutliner>
                

                    <main className="select-none canvas-container relative bg-slate-900/40 flex-1">
                        {/* Canvas component for the 3D world */}
                        <Canvas camera = {{ fov: 50, position: [2.14, 1.27, 1.78] }}
                            onPointerMissed={(e) => 
                            {
                                if(e.type === 'click')
                                {
                                    if(selectedActor)
                                    {
                                        // Deselect when clicking on the canvas background
                                        setSelectedActor(null)
                                    }
                                }
                                
                            }}>

                                {/* 
                                    Preset options: 'city', 'night', 'park', 'studio', 'sunset', 'dawn', 
                                    'forest', 'apartment', 'warehouse'
                                    - background: Renders the skybox in the 3D background
                                */}
                            <Environment preset="apartment" background/>
                            <ambientLight intensity= { Math.PI / 2 } />

                            <Grid
                                position={[0, -0.01, 0]}      // Slightly below origin to prevent z-fighting
                                args={[10.5, 10.5]}           // Plane dimensions
                                cellSize={0.4}                // Primary cell size
                                cellThickness={1}             // Primary line thickness
                                cellColor="#64748b"           // Color of main grid lines
                                sectionSize={4.0}             // Major section line spacing
                                sectionThickness={1.2}        // Major section line thickness
                                sectionColor={GetTailwindColor(`--color-default-white`)} // Color of major section lines
                                fadeDistance={50}             // How far the grid extends before fading out
                                fadeStrength={1}              // Fadeout dropoff strength
                                infiniteGrid                  // Extends grid endlessly
                            />

                            <Suspense fallback={<Loader/>}>
                                <HTMLSBWorldDrawer 
                                enablePivotCtrls={true}/>
                            </Suspense>

                            <OrbitControls ref={orbitalCameraCtrlRefCallback}
                            onStart= {() =>
                            {
                                setOrbitalCameraRotatingFlag(true)
                            }}
                            onEnd= {() =>
                            {
                                setOrbitalCameraRotatingFlag(false)
                            }}/>
                        </Canvas>

                        <SBAboutCreator />

                        {/* UI components */}
                        <div className="absolute top-4 left-4 flex items-center gap-2 text-white font-mono 
                        text-xs bg-none p-2 rounded">
                            <SBLoadButton
                                className="bg-slate-800/60"
                                onClick={handleLoad}
                            />
                            <SBSaveButton 
                                className="bg-slate-800/60" 
                                onClick={() => { void handleSave() }} 
                            />
                            <SBUndoButton
                                className="bg-slate-800/60"
                                onClick={() => 
                                {
                                    cmdManager.Undo()
                                }}
                            />

                            <SBRedoButton
                                className="bg-slate-800/60"
                                onClick={() => 
                                {
                                    cmdManager.Redo()
                                }}
                            />

                        {/**<p className="whitespace-pre-wrap">
                                {updateTetmatString()}
                            </p>

                            <p className="whitespace-pre-wrap">
                                {de_trs()}
                            </p>**/}
                        </div>
                            
                        
                        <SBActorPropertyPanel />
                        

                    </main>
            </>  
            )}
        </div>   
    )
}