import { PcolorLayer } from '@oceanum/deck-gl-grid';
import DatameshBaseLayer from './datamesh-base-layer.js';
import { buildScalarDatakeys } from './utils/coordinates.js';

const defaultProps = {
  ...DatameshBaseLayer.defaultProps,
  variable: { type: 'string', value: null },
  color: { type: 'array', value: [200, 200, 200] },
  material: false,
};

export default class DatameshPcolorLayer extends DatameshBaseLayer {
  static layerName = 'DatameshPcolorLayer';
  static defaultProps = defaultProps;

  _variablePropsChanged(props, oldProps) {
    return props.variable !== oldProps.variable;
  }

  _validateVariableProps(props) {
    if (!props.variable) {
      return 'DatameshPcolorLayer requires a "variable" prop';
    }
    return null;
  }

  _buildDatakeys(coordNames) {
    return buildScalarDatakeys(coordNames, this.props.variable);
  }

  _createInnerLayer(slicedData, datakeys) {
    return new PcolorLayer({
      id: `${this.props.id}-inner`,
      data: slicedData,
      datakeys,
      opacity: this.props.opacity,
      altitude: this.props.altitude,
      globalWrap: this.props.globalWrap,
      colormap: this.props.colormap,
      scale: this.props.scale,
      offset: this.props.offset,
      color: this.props.color,
      material: this.props.material,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
