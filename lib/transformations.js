'use strict'
function vertical (matrix) {
  return matrix.slice().reverse()
}

function horizontal (matrix) {
  return matrix.map(r => r.reverse() )
}

function flip (matrix, direction) {
  if (!['none', 'horizontal', 'vertical', 'both'].includes(direction)) {
    throw new Error('You can only flip by none, horizontal, vertical, or both')
  }

  if ( direction === 'vertical' ) { matrix = vertical(matrix) }
  else if ( direction === 'horizontal' ) { matrix = horizontal(matrix) }
  else if ( direction === 'both' ) { matrix = vertical(horizontal(matrix)) }
  return matrix;
}

function transpose(matrix) {
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < i; j++) {
            let temp = matrix[i][j]
            matrix[i][j] = matrix[j][i]
            matrix[j][i] = temp
        }
    }
    return matrix;
}

function rotate(matrix, degrees) {
    if (![0, 90, 180, 270].includes(degrees)) {
        throw new Error('You can only rotate by 0, 90, 180, or 270 degrees.')
    }
    // Original font matrices encoded with 90 degree rotation in clockwise direction.
    let rotated;
    switch(degrees) {
        case 0:
             // Rotate additional 270 degrees or -90 degrees such that we are at 0.
             rotated = transpose(matrix.map(r => r.slice()).reverse());
             break;      
        case 180:
            // Rotate additional 90 degrees by reversing and transposing.
            rotated = transpose(matrix.map(r => r.slice().reverse()));
            break;
        case 270:
            // Rotate additional 180 degrees by simply reversing rows and columns in place.
            rotated = matrix.map(r => r.slice().reverse()).reverse();
            break;
        default:
        case 90:
             // Original matrices are encoded to be at 90 degrees by default so do nothing.
             rotated = matrix;
             break;      
    }
    return rotated;
}

exports.transform = function (matrix, degrees, direction) {
  let result = matrix;
  result = rotate(result,degrees);
  result = flip(result,direction);
  return result;
}