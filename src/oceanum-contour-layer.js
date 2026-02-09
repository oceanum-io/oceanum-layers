import { ContourLayer } from '@oceanum/deck-gl-grid';
import DatameshBaseLayer from './datamesh-base-layer.js';
import { buildScalarDatakeys } from './utils/coordinates.js';

const defaultProps = {
  ...DatameshBaseLayer.defaultProps,
  variable: { type: 'string', value: null },
  levels: { type: 'array', value: [] },
  labelSize: { type: 'number', value: 12 },
  labelColor: { type: 'array', value: [255, 255, 255, 255] },
  smoothing: { type: 'boolean', value: false },
  numLabels: { type: 'number', value: 1 },
  color: { type: 'array', value: [200, 200, 200] },
};

export default class DatameshContourLayer extends DatameshBaseLayer {
  static layerName = 'DatameshContourLayer';
  static defaultProps = defaultProps;

  _variablePropsChanged(props, oldProps) {
    return props.variable !== oldProps.variable;
  }

  _validateVariableProps(props) {
    if (!props.variable) {
      return 'DatameshContourLayer requires a "variable" prop';
    }
    return null;
  }

  _buildDatakeys(coordNames) {
    return buildScalarDatakeys(coordNames, this.props.variable);
  }

  _createInnerLayer(slicedData, datakeys) {
    return new ContourLayer({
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
      levels: this.props.levels,
      labelSize: this.props.labelSize,
      labelColor: this.props.labelColor,
      smoothing: this.props.smoothing,
      numLabels: this.props.numLabels,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
