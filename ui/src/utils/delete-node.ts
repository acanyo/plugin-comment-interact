import type { Editor, PMNode, Transaction } from '@halo-dev/richtext-editor'

type EditorWithDispatch = {
  dispatchTransaction?: (tr: Transaction) => void
}

type NodeSelectionLike = {
  node?: PMNode
}

export const deleteNode = (nodeType: string, editor: Editor) => {
  const { state } = editor
  const $pos = state.selection.$anchor
  const editorWithDispatch = editor as unknown as EditorWithDispatch
  let done = false

  if ($pos.depth) {
    for (let d = $pos.depth; d > 0; d--) {
      const node = $pos.node(d)
      if (node.type.name === nodeType) {
        if (editorWithDispatch.dispatchTransaction) {
          editorWithDispatch.dispatchTransaction(
            state.tr.delete($pos.before(d), $pos.after(d)).scrollIntoView()
          )
        }
        done = true
      }
    }
  } else {
    const node = (state.selection as NodeSelectionLike).node
    if (node && node.type.name === nodeType) {
      editor.chain().deleteSelection().run()
      done = true
    }
  }

  if (!done) {
    const pos = $pos.pos

    if (pos) {
      const node = state.tr.doc.nodeAt(pos)

      if (node && node.type.name === nodeType) {
        if (editorWithDispatch.dispatchTransaction) {
          editorWithDispatch.dispatchTransaction(state.tr.delete(pos, pos + node.nodeSize))
        }
        done = true
      }
    }
  }

  return done
}
