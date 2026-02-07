// Mock @deck.gl/core for testing
export class CompositeLayer {
  constructor(props) {
    this.props = props || {};
    this.state = {};
    this.context = {};
  }

  setState(update) {
    Object.assign(this.state, update);
  }

  static defaultProps = {};
}

export class Layer extends CompositeLayer {}
