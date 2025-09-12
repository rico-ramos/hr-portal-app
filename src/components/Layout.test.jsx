import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';
import Layout from './Layout';

// Mock TopNav to provide a visible button that triggers onMenuClick
jest.mock('./TopNav', () => ({
    __esModule: true,
    default: ({ onMenuClick }) => (
        <div>
            <button aria-label="Open menu" onClick={onMenuClick}>☰</button>
        </div>
    ),
}));

// Mock SideNav to a simple nav element (so we can assert it's rendered)
jest.mock('./SideNav', () => ({
    __esModule: true,
    default: () => <nav aria-label="Side navigation">Side</nav>,
}));

function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
    return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('Layout', () => {
    test('drawer open/close and auto-close on navigation', () => {
        renderWithRouter(
            <Layout>
                <div>
                    <h1>Page</h1>
                    {/* Link to navigate and trigger auto-close */}
                    <Link to="/other">Go other</Link>
                </div>
            </Layout>
        );

        // Drawer container is in the DOM but hidden initially
        const drawerContainer = screen.getByRole('button', { name: /close menu/i }).closest('div[aria-hidden]');
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'true');

        // Panel exists with off-canvas transform class when closed
        const panel = screen.getByRole('dialog', { name: /navigation/i });
        expect(panel.className).toMatch(/-translate-x-full/);

        // Open via TopNav hamburger
        fireEvent.click(screen.getByLabelText(/open menu/i));

        // Drawer should be visible now
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'false');
        expect(panel.className).toMatch(/translate-x-0/);
        // Backdrop visible (opacity-100 class applied)
        const backdrop = screen.getAllByRole('button', { name: /close menu/i })[0]; // backdrop is the first "Close menu" button
        expect(backdrop.className).toMatch(/opacity-100/);

        // Close by clicking backdrop
        fireEvent.click(backdrop);
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'true');
        expect(panel.className).toMatch(/-translate-x-full/);

        // Open again
        fireEvent.click(screen.getByLabelText(/open menu/i));
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'false');

        // Close using the inner "✕" button
        const innerClose = screen.getAllByRole('button', { name: /close menu/i })[1];
        fireEvent.click(innerClose);
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'true');

        // Open again and then navigate — it should auto-close on route change
        fireEvent.click(screen.getByLabelText(/open menu/i));
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'false');

        fireEvent.click(screen.getByText(/go other/i)); // navigate
        // After navigation, the effect should close the drawer
        expect(drawerContainer).toHaveAttribute('aria-hidden', 'true');
    });
});
