import * as THREE from 'three';
import { type ISBCommand } from '../ISBCommand';
import { updateMaterialProperty, type MaterialFieldSchema } from '../../../Renderer/Material/SBMaterialProperties';

export class SBMaterialPropertyChangeCommand implements ISBCommand 
{
  public description: string
  private oldVal: any

  constructor(
    private material: THREE.Material | THREE.Material[],
    private newVal: any,
    private field: MaterialFieldSchema
  ) 
  {
    this.material = material;
    this.newVal = newVal;
    this.field = field;
    const oldValue = this.field.value;
    this.oldVal =
      oldValue instanceof THREE.Color ||
      oldValue instanceof THREE.Vector2 ||
      oldValue instanceof THREE.Vector3
        ? oldValue.clone()
        : oldValue;

    this.description = `Change Material Property: ${field.key} from ${this.oldVal} to ${newVal}`;
  }

  Execute(): void 
  {
    updateMaterialProperty(this.material, this.field, this.newVal);
  }

  Undo(): void 
  {
    updateMaterialProperty(this.material, this.field, this.oldVal);
  }
}
