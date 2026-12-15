// AsyncStorage s'appuie sur un module natif absent de l'environnement de test.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
