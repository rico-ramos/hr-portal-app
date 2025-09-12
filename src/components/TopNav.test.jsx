import { render, screen, fireEvent } from '@testing-library/react';
import TopNav from './TopNav';
import { Provider } from 'react-redux';
import { store } from '../store/store';
import { MemoryRouter } from 'react-router-dom';
import * as redux from 'react-redux';

describe('TopNav', () => {
    const mockDispatch = jest.fn();
    beforeEach(() => {
        jest.spyOn(redux, 'useDispatch').mockReturnValue(mockDispatch);
        jest.spyOn(redux, 'useSelector').mockReturnValue({ name: 'Jane Doe' });
    });
    afterEach(() => {
        jest.restoreAllMocks();
        mockDispatch.mockClear();
    });

    test('renders user name, profile link, and logout button', () => {
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <TopNav onMenuClick={() => { }} />
                </MemoryRouter>
            </Provider>
        );
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
        expect(screen.getByText('My Profile')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
        expect(screen.getByText('HR Portal')).toBeInTheDocument();
    });

    test('calls onMenuClick when hamburger is clicked', () => {
        const onMenuClick = jest.fn();
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <TopNav onMenuClick={onMenuClick} />
                </MemoryRouter>
            </Provider>
        );
        fireEvent.click(screen.getByLabelText(/open menu/i));
        expect(onMenuClick).toHaveBeenCalled();
    });

    test('dispatches logout when logout button is clicked', () => {
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <TopNav onMenuClick={() => { }} />
                </MemoryRouter>
            </Provider>
        );
        fireEvent.click(screen.getByText('Logout'));
        expect(mockDispatch).toHaveBeenCalled();
    });
});