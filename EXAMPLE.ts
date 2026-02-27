/**
 * CodeGuard Example File
 * This file demonstrates various code issues that CodeGuard can detect.
 * Deploy this as a test file to see all 10 rules in action.
 */

// ============================================================
// RULE 1: nullUndefinedAccess
// ============================================================
function exampleNullAccess(obj: { name?: string; address?: { city: string } }) {
  // ❌ Flag: accessing .city when address may be undefined
  const city = obj.address.city;
  // ✅ Better: use optional chaining
  const betterCity = obj.address?.city;
}

// ============================================================
// RULE 2: unsafeMethodCalls
// ============================================================
function exampleUnsafeMethod(value: unknown) {
  // ❌ Flag: calling .split() when value type is unknown
  const parts = value.split(',');

  // ❌ Flag: calling .map() on unknown type
  const doubled = value.map((x: any) => x * 2);
}

// ============================================================
// RULE 3: divisionRisks
// ============================================================
function exampleDivisionRisk(numerator: number, divisor: number | 0) {
  // ❌ Flag: dividing by what could be 0
  const result = numerator / divisor;
  
  // ✅ Better:
  if (divisor !== 0) {
    const safeResult = numerator / divisor;
  }
}

// ============================================================
// RULE 4: arrayIndexRisks
// ============================================================
function exampleArrayIndexRisk(arr: number[]) {
  // ❌ Flag: accessing arr[10] without checking length
  const value = arr[10];

  // ✅ Better:
  if (arr.length > 10) {
    const safeValue = arr[10];
  }
}

// ============================================================
// RULE 5: objectPropertyRisks
// ============================================================
function exampleDeepPropertyAccess(user: any) {
  // ❌ Flag: deep chain (3+ levels) without optional chaining or null guard
  const email = user.profile.account.email;

  // ✅ Better: use optional chaining
  const safeEmail = user?.profile?.account?.email;
}

// ============================================================
// RULE 6: asyncMisuse
// ============================================================
async function exampleAsyncMisuse() {
  // ❌ Flag: await without try/catch
  const response = await fetch('https://api.example.com/data');
  const data = await response.json();

  // ✅ Better: wrap in try/catch
  try {
    const safeResponse = await fetch('https://api.example.com/data');
    const safeData = await safeResponse.json();
  } catch (error) {
    console.error('Failed to fetch data', error);
  }

  // ❌ Flag: floating promise (.then without .catch)
  fetch('https://api.example.com').then(res => res.json());

  // ✅ Better: add .catch()
  fetch('https://api.example.com')
    .then(res => res.json())
    .catch(err => console.error(err));
}

// ============================================================
// RULE 7: dangerousFunctions
// ============================================================
function exampleDangerousFunctions() {
  // ❌ Flag: eval() is a critical security risk
  const result = eval('1 + 2');

  // ❌ Flag: new Function() is a critical security risk
  const compute = new Function('return 1 + 2');

  // ❌ Flag: setTimeout with string argument is a security risk
  setTimeout('doSomething()', 1000);

  // ✅ Better:
  setTimeout(() => doSomething(), 1000);

  // ❌ Flag: innerHTML assignment can introduce XSS vulnerabilities
  const div = document.createElement('div');
  div.innerHTML = '<h1>Hello</h1>';

  // ✅ Better:
  div.textContent = 'Hello';

  // ❌ Flag: document.write() can cause DOM issues
  document.write('<h1>Page Content</h1>');
}

// ============================================================
// RULE 8: mutationRisks
// ============================================================
function exampleMutationRisk(config: { timeout?: number } | null) {
  // ❌ Flag: assigning to property of potentially null object
  config.timeout = 5000;

  // ✅ Better:
  if (config) {
    config.timeout = 5000;
  }
}

// ============================================================
// RULE 9: infiniteLoopRisk
// ============================================================
function exampleInfiniteLoop() {
  // ❌ Flag: while(true) with no break or return statement
  while (true) {
    console.log('This loops forever!');
  }

  // ✅ Better: add a break condition
  let count = 0;
  while (true) {
    console.log('Counting:', count);
    count++;
    if (count >= 10) {
      break;
    }
  }
}

// ============================================================
// RULE 10: domAccessRisks (browser context only)
// ============================================================
function exampleDomAccessRisk() {
  // ❌ Flag: querySelector returns Element | null, need null check
  const button = document.querySelector('#myButton');
  button.addEventListener('click', () => console.log('Clicked!'));

  // ✅ Better: check for null first
  const safeButton = document.querySelector('#myButton');
  if (safeButton) {
    safeButton.addEventListener('click', () => console.log('Clicked!'));
  }

  // ❌ Flag: getElementById can return null
  const form = document.getElementById('myForm');
  form.submit();

  // ✅ Better: add null check or use optional chaining
  const safeForm = document.getElementById('myForm');
  safeForm?.submit();
}

// Helper function referenced in examples
function doSomething() {
  console.log('Doing something...');
}
