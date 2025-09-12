import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as useAuthHook from '../hooks/useAuth';
import SideNav from './SideNav';

function renderNav(authOverrides = {}) {
    jest.spyOn(useAuthHook, 'useAuth').mockReturnValue({
        isAdmin: false,
        isHR: false,
        ...authOverrides,
    });
    return render(
        <MemoryRouter>
            <SideNav />
        </MemoryRouter>
    );
}

describe('SideNav', () => {
    afterEach(() => jest.restoreAllMocks());

    test('shows Dashboard, Leaves, and My Profile for regular employee', () => {
        renderNav();
        expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/leaves/i)).toBeInTheDocument();
        expect(screen.getByText(/my profile/i)).toBeInTheDocument();
        expect(screen.queryByText(/employees/i)).not.toBeInTheDocument();
    });

    test('shows Employees link for admin', () => {
        renderNav({ isAdmin: true });
        expect(screen.getByText(/employees/i)).toBeInTheDocument();
        expect(screen.queryByText(/my profile/i)).not.toBeInTheDocument();
    });

    test('shows Employees link for HR', () => {
        renderNav({ isHR: true });
        expect(screen.getByText(/employees/i)).toBeInTheDocument();
        expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/leaves/i)).toBeInTheDocument();
        expect(screen.queryByText(/my profile/i)).not.toBeInTheDocument();
    });
});