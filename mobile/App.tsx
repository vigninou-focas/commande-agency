import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Container } from './src/presentation/container';
import { RootNavigator } from './src/presentation/navigation/root-navigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <Container>
        <StatusBar style="dark" />
        <RootNavigator />
      </Container>
    </SafeAreaProvider>
  );
}
