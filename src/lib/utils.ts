export function loadFromLocalStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') {
    return defaultValue;
  }

  try {
    const serializedState = localStorage.getItem(key);
    if (serializedState === null) {
      return defaultValue;
    }

    return JSON.parse(serializedState) as T;
  } catch (error) {
    console.error('Error loading state from localStorage:', error);
    return defaultValue;
  }
}

export function saveToLocalStorage<T>(key: string, state: T): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem(key, serializedState);
  } catch (error) {
    console.error('Error saving state to localStorage:', error);
  }
}
