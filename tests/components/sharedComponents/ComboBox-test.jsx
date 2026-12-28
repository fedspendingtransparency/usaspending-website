/**
 * @jest-environment jsdom
 */
import React from 'react';
import userEvent from '@testing-library/user-event';
import { render, screen } from 'test-utils';
import ComboBox from 'components/sharedComponents/ComboBox';

const optionsArray = [
    { text: 'Alpha', value: 'a' },
    { text: 'Beta', value: 'b' }
];

const baseProps = {
    optionsArray,
    label: 'Test Box',
    formName: 'test-box',
    onSelect: jest.fn()
};

describe('ComboBox', () => {
    it('calls the latest onClearSelect, not the one from the first render', async () => {
        const user = userEvent.setup();
        const firstHandler = jest.fn();
        const latestHandler = jest.fn();

        const { rerender } = render(
            <ComboBox {...baseProps} defaultValue="Alpha" onClearSelect={firstHandler} />
        );
        // simulate the parent re-rendering with a new handler (new closure over new state)
        rerender(
            <ComboBox {...baseProps} defaultValue="Alpha" onClearSelect={latestHandler} />
        );

        await user.click(screen.getByRole('button', { name: 'test-box-on-clear' }));

        expect(latestHandler).toHaveBeenCalledTimes(1);
        expect(firstHandler).not.toHaveBeenCalled();
    });

    it('clears the input when the clear button is clicked', async () => {
        const user = userEvent.setup();
        render(<ComboBox {...baseProps} defaultValue="Alpha" onClearSelect={jest.fn()} />);

        expect(screen.getByLabelText('Test Box')).toHaveValue('Alpha');
        await user.click(screen.getByRole('button', { name: 'test-box-on-clear' }));
        expect(screen.getByLabelText('Test Box')).toHaveValue('');
    });

    it('exposes the full value as a title so truncated text can be read on hover', () => {
        render(<ComboBox {...baseProps} defaultValue="A very long budget function title" />);
        expect(screen.getByLabelText('Test Box'))
            .toHaveAttribute('title', 'A very long budget function title');
    });

    it('does not render an empty title when there is no value', () => {
        render(<ComboBox {...baseProps} />);
        expect(screen.getByLabelText('Test Box')).not.toHaveAttribute('title');
    });
});
