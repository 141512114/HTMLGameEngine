"use strict";

function _classCallCheck(instance, Constructor) { if (!(instance instanceof Constructor)) { throw new TypeError("Cannot call a class as a function"); } }

function _defineProperties(target, props) { for (var i = 0; i < props.length; i++) { var descriptor = props[i]; descriptor.enumerable = descriptor.enumerable || false; descriptor.configurable = true; if ("value" in descriptor) descriptor.writable = true; Object.defineProperty(target, descriptor.key, descriptor); } }

function _createClass(Constructor, protoProps, staticProps) { if (protoProps) _defineProperties(Constructor.prototype, protoProps); if (staticProps) _defineProperties(Constructor, staticProps); return Constructor; }

// Declare constants (mostly static objects like the playground and the header objects)
var const_playground_cont = document.getElementById('playground-container');
var const_playground = document.getElementById('playground');
var const_action_list = document.getElementById('actionlist');
var const_array_container = ["div", "section"];
var onpressed = false,
    onpressed_element = null,
    onhovered_container = null;

function moveElementToPos(m_event) {
  if (onpressed_element != null && const_action_list != null) {
    var origin_x = m_event.clientX - const_action_list.offsetWidth;
    onpressed_element.style.left = origin_x - onpressed_element.offsetWidth / 2 + "px";
    onpressed_element.style.top = m_event.clientY + 2 + "px";
  }
}

var selfCMS_element =
/*#__PURE__*/
function () {
  function selfCMS_element(type) {
    _classCallCheck(this, selfCMS_element);

    // Clone the template node, edit it to fit the element and add actions to it
    var create_element = this.createElement(type); // If the user presses down on the element

    ['mousedown', 'touchstart'].forEach(function (event) {
      create_element.addEventListener(event, function (m_event) {
        if (onpressed == false && onpressed_element == null) {
          // Abort the normal "hitbox" if the element is a container and currently contains atleast one element
          if (const_array_container.find(function (element) {
            return element == type;
          }) && this.getElementsByClassName('element-contel')[0].childElementCount > 0) {
            return;
          } else {
            // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
            onpressed_element = this;
            const_playground_cont.appendChild(onpressed_element);
            moveElementToPos(m_event);
          }
        }
      }, false);

      if (const_array_container.find(function (element) {
        return element == type;
      })) {
        create_element.getElementsByClassName('element-title-cont')[0].addEventListener(event, function (m_event) {
          // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
          onpressed_element = this.parentNode;
          const_playground_cont.appendChild(onpressed_element);
          moveElementToPos(m_event);
        });
      }
    }); // If the element has anyone of the types stored in this array (if it's basically a container element)

    if (const_array_container.find(function (element) {
      return element == type;
    })) {
      // If the user enters the elements boundaries with his cursor
      ['mouseenter', 'touchstart'].forEach(function (event) {
        create_element.addEventListener(event, function () {
          if (onpressed == true && onpressed_element != null && onpressed_element != this) {
            onhovered_container = this.getElementsByClassName('element-contel')[0];
          }
        }, false);
      }); // If the user leaves the elements boundaries with his cursor

      ['mouseleave', 'mouseout', 'touchend', 'touchcancel'].forEach(function (event) {
        create_element.addEventListener(event, function () {
          if (onhovered_container == this.getElementsByClassName('element-contel')[0]) {
            onhovered_container = null;
          }
        }, false);
      });
    } // Save the created element into a variable, which is available across the whole class


    this.final_element = create_element;
  }

  _createClass(selfCMS_element, [{
    key: "createElement",
    value: function createElement(type) {
      // Create the div which holds the whole element, defines it's class and functions
      var element_cont = document.createElement('div');
      element_cont.classList.add('element-container', type + '-element', 'grabbable');
      element_cont.setAttribute('element-type', type); // Handle different element types and what content they require

      switch (type) {
        case 'div':
        case 'section':
          // Create a little title thing, just to make clear what type an element has
          var element_title_cont = document.createElement('div');
          element_title_cont.classList.add('element-title-cont');
          var element_title = document.createElement('h3');
          element_title.classList.add('element-title');
          element_title.innerHTML = type;
          element_title_cont.appendChild(element_title);
          element_cont.appendChild(element_title_cont); // A div which holds other elements

          var element_contel = document.createElement('div');
          element_contel.classList.add('element-contel');
          element_cont.appendChild(element_contel);
          break;

        default:
          // Create a little title thing, just to make clear what type an element has
          var element_title = document.createElement('h3');
          element_title.classList.add('element-title');
          element_title.innerHTML = type;
          element_cont.appendChild(element_title);
          break;
      } // Return the result, the created element


      return element_cont;
    }
  }, {
    key: "getElement",
    value: function getElement() {
      // This function is meant to return the finalized element to the public (to the user, basically)
      return this.final_element;
    }
  }]);

  return selfCMS_element;
}(); // If the user is pressing (or releasing) any mouse button inside the viewport


['mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (event) {
  window.addEventListener(event, function () {
    onpressed = !onpressed; // Releasing the mouse button

    if (onpressed == false) {
      const_playground_cont.style.cursor = ""; // If the user releases any mouse button (not pressing any mouse button), the element will be re-appended to the playground

      if (onpressed_element != null) {
        if (onhovered_container == null) {
          const_playground.appendChild(onpressed_element);
        } else {
          onhovered_container.appendChild(onpressed_element);
          onpressed_element.style.top = '';
          onpressed_element.style.left = '';
        }
      } // Reset every variable connected with mouse actions


      onpressed_element = null;
      onhovered_container = null;
    } else if (onpressed == true && onpressed_element != null) {
      const_playground_cont.style.cursor = "grabbing";
    }
  }, false);
}); // If the user is moving his cursor inside the viewport

['mousemove', 'touchmove'].forEach(function (event) {
  window.addEventListener(event, function (m_event) {
    // If the user is pressing any mouse button and an element is attached to the cursor, move / update the element
    if (onpressed == true && onpressed_element != null) {
      moveElementToPos(m_event);
    }
  });
}); // Function to create elements and append them to the playground

function selfCMS_createElement(btn) {
  if (const_playground != null) {
    var temp_element_class = new selfCMS_element(btn.getAttribute('element-type'));
    var temp_element_object = temp_element_class.getElement();

    if (temp_element_object == null) {
      console.log("ERROR: There was no object found. Getting an element is hard bruh");
      return;
    } else {
      const_playground.appendChild(temp_element_object);
    }
  }
}