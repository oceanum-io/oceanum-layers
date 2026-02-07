import { PartmeshLayer } from '@oceanum/deck-gl-grid';
import DatameshBaseLayer from './datamesh-base-layer.js';
import { buildVectorDatakeys } from './utils/coordinates.js';

const defaultProps = {
  ...DatameshBaseLayer.defaultProps,
  uVariable: { type: 'string', value: null },
  vVariable: { type: 'string', value: null },
  magnitudeVariable: { type: 'string', value: null },
  directionVariable: { type: 'string', value: null },
  speed: { type: 'number', value: 1.0 },
  size: { type: 'number', value: 3 },
  directionConvention: { type: 'string', value: 'NAUTICAL_FROM' },
  color: { type: 'array', value: [200, 200, 200] },
};

export default class DatameshPartmeshLayer extends DatameshBaseLayer {
  static layerName = 'DatameshPartmeshLayer';
  static defaultProps = defaultProps;

  _variablePropsChanged(props, oldProps) {
    return (
      props.uVariable !== oldProps.uVariable ||
      props.vVariable !== oldProps.vVariable ||
      props.magnitudeVariable !== oldProps.magnitudeVariable ||
      props.directionVariable !== oldProps.directionVariable
    );
  }

  _validateVariableProps(props) {
    const hasUV = props.uVariable && props.vVariable;
    const hasMagDir = props.magnitudeVariable && props.directionVariable;

    if (!hasUV && !hasMagDir) {
      return 'DatameshPartmeshLayer requires either (uVariable + vVariable) or (magnitudeVariable + directionVariable)';
    }
    if (hasUV && hasMagDir) {
      return 'DatameshPartmeshLayer: provide either (uVariable + vVariable) or (magnitudeVariable + directionVariable), not both';
    }
    return null;
  }

  _buildDatakeys(coordNames) {
    return buildVectorDatakeys(coordNames, this.props);
  }

  _createInnerLayer(slicedData, datakeys) {
    return new PartmeshLayer({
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
      speed: this.props.speed,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
