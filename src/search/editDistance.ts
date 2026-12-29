export function damerauLevenshtein(
  left: string,
  right: string,
  maximumDistance = 2,
): number {
  if (left === right) return 0;
  if (Math.abs(left.length - right.length) > maximumDistance) {
    return maximumDistance + 1;
  }

  const matrix = Array.from({ length: left.length + 1 }, (_, row) =>
    Array.from({ length: right.length + 1 }, (_, column) =>
      row === 0 ? column : column === 0 ? row : 0,
    ),
  );

  for (let row = 1; row <= left.length; row += 1) {
    let rowMinimum = Number.POSITIVE_INFINITY;

    for (let column = 1; column <= right.length; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      const substitution = matrix[row - 1][column - 1] + substitutionCost;
      const insertion = matrix[row][column - 1] + 1;
      const deletion = matrix[row - 1][column] + 1;

      let distance = Math.min(substitution, insertion, deletion);

      if (
        row > 1 &&
        column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        distance = Math.min(distance, matrix[row - 2][column - 2] + 1);
      }

      matrix[row][column] = distance;
      rowMinimum = Math.min(rowMinimum, distance);
    }

    if (rowMinimum > maximumDistance) return maximumDistance + 1;
  }

  return matrix[left.length][right.length];
}
