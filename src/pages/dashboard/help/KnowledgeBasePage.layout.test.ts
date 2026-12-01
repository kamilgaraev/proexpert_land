import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import KnowledgeBasePage from './KnowledgeBasePage';

const renderPage = () => render(createElement(MemoryRouter, null, createElement(KnowledgeBasePage)));

describe('KnowledgeBasePage layout', () => {
  it('places the question form after the assistant heading and before suggested questions', () => {
    renderPage();

    const heading = screen.getByRole('heading', { name: 'Помощник МОСТ', level: 1 });
    const question = screen.getByRole('textbox', { name: 'Ваш вопрос' });
    const suggestion = screen.getByRole('button', { name: 'Как пригласить сотрудника?' });

    expect(heading.compareDocumentPosition(question)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(question.compareDocumentPosition(suggestion)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('uses suggested questions to fill the form without submitting it', () => {
    renderPage();
    const submit = screen.getByRole('button', { name: 'Спросить' });
    expect(submit).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Как пригласить сотрудника?' }));

    expect(screen.getByRole('textbox', { name: 'Ваш вопрос' })).toHaveValue('Как пригласить сотрудника?');
    expect(submit).toBeEnabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
