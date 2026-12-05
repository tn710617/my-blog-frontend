import React from 'react'
import { render, fireEvent } from '@testing-library/react'
import { IntlProvider } from 'react-intl'
import en from '../../locales/en.json'
import SearchBoxComponent from './SearchBoxComponent'

vi.mock('./SearchBoxInput', () => ({
  default: () => <div>SearchInput</div>
}))

describe('SearchBoxComponent', () => {
  it('closes on ESC key', () => {
    const setShow = vi.fn()
    const setDropdown = vi.fn()
    render(
      <IntlProvider locale="en" messages={en}>
        <SearchBoxComponent
          showSearchBoxComponent={true}
          setShowSearchBoxComponent={setShow}
          showSearchResultDropdown={true}
          setShowSearchResultDropdown={setDropdown}
        />
      </IntlProvider>
    )

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(setShow).toHaveBeenCalledWith(false)
    expect(setDropdown).toHaveBeenCalledWith(false)
  })
})
