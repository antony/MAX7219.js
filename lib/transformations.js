'use strict'
function vertical (matrix) {
  return matrix.reverse()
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

function rotate (matrix, degrees) {
  if (![0, 90, 180, 270].includes(degrees)) {
    throw new Error('You can only rotate by 0, 90, 180, or 270 degrees')
  }

 const rotated = matrix.map(r => r.slice()).reverse()
 
 for (let i = 0; i < rotated.length; i++) {
   for (let j = 0; j < i; j++) {
     let temp = rotated[i][j]
     rotated[i][j] = rotated[j][i]
     rotated[j][i] = temp
   }
 }

 return rotated;
}

exports.transform = function (matrix, degrees, direction) {
  let result = matrix;
  result = rotate(result,degrees);
  result = flip(result,direction);
  return result;
}