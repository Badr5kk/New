import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CatalogService } from './catalog.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('catalog')
@UseGuards(RolesGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // Full catalog for kiosk/POS (public endpoint, kiosk uses API key in header)
  @Get()
  @Public()
  getFullCatalog(@Query('storeId') storeId: string = 'store_main') {
    return this.catalogService.getFullCatalog(storeId);
  }

  // ─── Categories ──────────────────────────────────────────────────────────

  @Get('categories')
  getCategories() {
    return this.catalogService.getCategories();
  }

  @Post('categories')
  @Roles(UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalogService.createCategory(dto);
  }

  @Patch('categories/:id')
  @Roles(UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.catalogService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @Roles(UserRole.SUPER_ADMIN)
  deleteCategory(@Param('id') id: string) {
    return this.catalogService.deleteCategory(id);
  }

  // ─── Products ────────────────────────────────────────────────────────────

  @Get('products')
  getProducts(@Query('categoryId') categoryId?: string) {
    return this.catalogService.getProducts(categoryId);
  }

  @Get('products/:id')
  getProduct(@Param('id') id: string) {
    return this.catalogService.getProduct(id);
  }

  @Post('products')
  @Roles(UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  createProduct(@Body() dto: CreateProductDto) {
    return this.catalogService.createProduct(dto);
  }

  @Patch('products/:id')
  @Roles(UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.catalogService.updateProduct(id, dto);
  }

  @Delete('products/:id')
  @Roles(UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  deleteProduct(@Param('id') id: string) {
    return this.catalogService.deleteProduct(id);
  }
}
