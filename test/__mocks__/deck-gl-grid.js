// Mock @oceanum/deck-gl-grid layers for testing
class MockLayer {
  constructor(props) {
    this.props = props;
  }
}

export class PcolorLayer extends MockLayer {}
export class ParticleLayer extends MockLayer {}
export class PartmeshLayer extends MockLayer {}
export class ContourLayer extends MockLayer {}
