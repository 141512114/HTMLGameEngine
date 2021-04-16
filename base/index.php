<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" initial-scale="1" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
    </head>
    
    <body>
        <template id="preset-element">
            <div class="element-container grabbable" element-type="None">
                <h3 class="element-title">None</h3>
            </div>
        </template>

        <section id="main">
            <div id="actionlist" class="main-div">
                <ul class="header-main-ul">
                    <li class="header-main-li">Account
                    </li><li class="header-main-li">Settings
                    </li><li class="header-main-li log-out">Log out
                    </li>
                </ul>
            </div>

            <div id="playground-container" class="main-div">
                <div id="playground"></div>
            </div>

            <div id="elementlist" class="main-div">
                <ul class="header-main-ul-creator">
                    <li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="p">P</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="a">A</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="div">Div</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="section">Section</button>
                    </li>
                </ul>
            </div>
        </section>

        <script src="./js/base.prod.js" type="text/javascript"></script>
    </body>
</html>