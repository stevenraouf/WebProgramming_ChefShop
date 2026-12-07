declare module 'ml-knn' {
  export default class KNN<Label extends string> {
    constructor(samples: number[][], labels: Label[], options: { k: number });
    predict(sample: number[]): Label;
  }
}
