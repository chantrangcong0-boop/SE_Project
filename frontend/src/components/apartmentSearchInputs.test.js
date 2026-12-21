import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('ô tìm căn hộ không cắt chuỗi trước khi ứng dụng chuẩn hóa', async () => {
  for (const file of ['WorkspaceSearch.jsx', 'ApartmentSearch.jsx']) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8')
    assert.doesNotMatch(source, /maxLength=\{32\}/)
  }

  const workspaceSearch = await readFile(new URL('WorkspaceSearch.jsx', import.meta.url), 'utf8')
  const apartmentListPage = await readFile(new URL('../pages/ApartmentListPage.jsx', import.meta.url), 'utf8')
  const apartmentSearch = await readFile(new URL('ApartmentSearch.jsx', import.meta.url), 'utf8')
  assert.match(workspaceSearch, /apartmentCodeValidationMessage\(query\)/)
  assert.match(apartmentListPage, /apartmentCodeValidationMessage\(inputValue\)/)
  assert.match(apartmentSearch, /role="alert"/)
})
