export class BaseRepository {
  protected readonly modelName: string;

  constructor(modelName: string) {
    this.modelName = modelName;
  }
}
