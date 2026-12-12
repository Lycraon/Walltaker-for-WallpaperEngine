export function setVisibility(jqItemName, state) {
  $(jqItemName).css('visibility', state);
}

export function setVisible(jqItemName) {
  setVisibility(jqItemName, 'visible');
}

export function setHidden(jqItemName) {
  setVisibility(jqItemName, 'hidden');
}

export function setCollapsed(jqItemName) {
  setVisibility(jqItemName, 'collapse');
}

export function toggleAttribute(elem, attName, value) {
  elem.hasAttribute(attName)
    ? elem.removeAttribute(attName)
    : elem.setAttribute(attName, value);
}
