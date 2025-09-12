
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { store } from '../store/store';
import LoginPage from '../pages/LoginPage';

const renderWithProviders = (ui)=>render(<Provider store={store}><BrowserRouter>{ui}</BrowserRouter></Provider>);

test('renders and validates login form', async () => {
  renderWithProviders(<LoginPage />);
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  expect(await screen.findAllByText(/required/i)).toHaveLength(2);
});
