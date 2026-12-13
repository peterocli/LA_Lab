export const SECRET_PRIME = 97

export function modPrime(value:number){return ((value%SECRET_PRIME)+SECRET_PRIME)%SECRET_PRIME}
function modularPower(base:number,exponent:number){let result=1,current=modPrime(base),power=exponent;while(power>0){if(power%2===1)result=modPrime(result*current);current=modPrime(current*current);power=Math.floor(power/2)}return result}
export function solveModularSystem(matrix:number[][],values:number[]){
  const size=values.length
  const augmented=matrix.map((row,index)=>[...row.map(modPrime),modPrime(values[index])])
  for(let column=0;column<size;column++){
    const pivot=augmented.findIndex((row,index)=>index>=column&&row[column]!==0)
    if(pivot<0)return null
    ;[augmented[column],augmented[pivot]]=[augmented[pivot],augmented[column]]
    const inverse=modularPower(augmented[column][column],SECRET_PRIME-2)
    augmented[column]=augmented[column].map(value=>modPrime(value*inverse))
    for(let row=0;row<size;row++)if(row!==column){const factor=augmented[row][column];augmented[row]=augmented[row].map((value,index)=>modPrime(value-factor*augmented[column][index]))}
  }
  return augmented.map(row=>row[size])
}
