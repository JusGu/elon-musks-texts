import '@mantine/core/styles.css';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { MantineProvider, createTheme } from '@mantine/core';

const theme = createTheme({
  colors: {
    dark: ['#C1C2C5', '#A6A7AB', '#909296', '#5c5f66', '#373A40', '#2C2E33', '#25262b', '#1A1B1E', '#141517', '#101113'],
  },
  components: {
    Tooltip: { defaultProps: { color: 'dark.6' } },
  },
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <MantineProvider theme={theme} forceColorScheme="dark">
    <App />
  </MantineProvider>
);
