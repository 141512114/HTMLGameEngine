<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" initial-scale="1" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" />
    </head>
    
    <body>
        <header id="main">
            <nav id="main-desktop">
                <ul class="header-main-ul">
                    <li class="header-main-li">Account
                    </li><li class="header-main-li">Settings
                    </li><li class="header-main-li log-out">Log out
                    </li>
                </ul>
                <ul class="header-main-ul-creator">
                    <li class="header-main-li-element"><button onclick="selfCMS_createPackageElement(this)" elementType="0">Test element</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createPackageElement(this)" elementType="1">Test element</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createPackageElement(this)" elementType="2">Test element</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createPackageElement(this)" elementType="3">Test element</button>
                    </li>
                </ul>
            </nav>
        </header>

        <script type="text/javascript">
            function selfCMS_createPackageElement(btn) {
                console.log(btn.getAttribute('elementType'));
            }
        </script>
    </body>
</html>